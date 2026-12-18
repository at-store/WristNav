import CoreBluetooth
import ExpoModulesCore
import UIKit

public class WristNavBluetoothModule: Module {
  private let scanner = ForegroundScanner()

  public func definition() -> ModuleDefinition {
    Name("WristNavBluetooth")

    AsyncFunction("status") { (promise: Promise) in
      scanner.requestStatus(promise)
    }.runOnQueue(.main)

    AsyncFunction("scan") { (seconds: Int, promise: Promise) in
      scanner.scan(seconds: seconds, promise: promise)
    }.runOnQueue(.main)

    AsyncFunction("retrieveConnected") { (promise: Promise) in
      scanner.retrieveConnected(promise)
    }.runOnQueue(.main)

    AsyncFunction("discoverGatt") { (selection: String, promise: Promise) in
      scanner.discoverGatt(selection: selection, promise: promise)
    }.runOnQueue(.main)

    AsyncFunction("stop") {
      scanner.stop()
    }.runOnQueue(.main)

    OnAppEntersBackground {
      scanner.stop()
    }
    OnDestroy {
      DispatchQueue.main.async { [scanner] in scanner.stop() }
    }
  }
}

private final class ForegroundScanner: NSObject, CBCentralManagerDelegate, CBPeripheralDelegate {
  // ProbeWatch reports Xiaomi GATT FDAB on the M2351W1. This is a diagnostic filter, not the RFCOMM SPP UUID.
  private static let connectedService = CBUUID(string: "FDAB")
  private lazy var central = CBCentralManager(delegate: self, queue: .main, options: [
    CBCentralManagerOptionShowPowerAlertKey: false
  ])
  private var pendingStatus: ((String) -> Void)?
  private var statusDeadline: DispatchWorkItem?
  private var pendingScan: Promise?
  private var deadline: DispatchWorkItem?
  private var devices: [UUID: [String: Any]] = [:]
  private var scanning = false
  private var lookupCandidates: [String: UUID] = [:]
  private var lookupExpiry: TimeInterval = 0
  private var gatt: GattSession?
  private var releasing: CBPeripheral?

  private final class GattSession {
    let peripheral: CBPeripheral
    let promise: Promise
    var deadline: DispatchWorkItem?
    var remainingServices: ArraySlice<CBService> = []
    var metadata: [[String: Any]] = []

    init(_ peripheral: CBPeripheral, _ promise: Promise) {
      self.peripheral = peripheral
      self.promise = promise
    }
  }

  private static func isWatch(_ name: String?) -> Bool {
    name?.range(of: #"^Redmi Watch 5 Active( [0-9A-F]{4})?$"#, options: [.regularExpression, .caseInsensitive]) != nil
  }

  private var state: String {
    switch central.state {
    case .unknown: return "unknown"
    case .resetting: return "resetting"
    case .unsupported: return "unsupported"
    case .unauthorized: return "unauthorized"
    case .poweredOff: return "poweredOff"
    case .poweredOn: return "poweredOn"
    @unknown default: return "unknown"
    }
  }

  func requestStatus(_ promise: Promise) {
    waitForState { value in promise.resolve(value) }
  }

  func retrieveConnected(_ promise: Promise) {
    lookupCandidates.removeAll()
    waitForState { [weak self] value in
      guard let self, value == "poweredOn" else {
        promise.resolve(["state": value, "devices": [[String: String]]()] as [String: Any])
        return
      }
      guard UIApplication.shared.applicationState == .active else {
        promise.resolve(["state": "unavailable", "devices": [[String: String]]()] as [String: Any])
        return
      }
      self.lookupExpiry = ProcessInfo.processInfo.systemUptime + 60
      let devices = self.central.retrieveConnectedPeripherals(withServices: [Self.connectedService])
        .prefix(50).map { peripheral -> [String: Any] in
          let token = UUID().uuidString
          let eligible = Self.isWatch(peripheral.name)
          if eligible { self.lookupCandidates[token] = peripheral.identifier }
          var device: [String: Any] = ["id": token, "canDiscover": eligible]
          if let name = peripheral.name { device["name"] = name }
          return device
        }
      promise.resolve(["state": value, "devices": devices] as [String: Any])
    }
  }

  private func waitForState(_ completion: @escaping (String) -> Void) {
    if UIApplication.shared.applicationState != .active {
      completion("unavailable")
      return
    }
    finishStatus(overriding: "unavailable")
    pendingStatus = completion
    if central.state != .unknown && central.state != .resetting {
      finishStatus()
    } else {
      let timeout = DispatchWorkItem { [weak self] in self?.finishStatus() }
      statusDeadline = timeout
      DispatchQueue.main.asyncAfter(deadline: .now() + 3, execute: timeout)
    }
  }

  func scan(seconds: Int, promise: Promise) {
    finishStatus(overriding: "unavailable")
    finish("cancelled")
    if UIApplication.shared.applicationState != .active {
      promise.resolve(["state": "unavailable", "reason": "unavailable", "devices": []] as [String: Any])
      return
    }
    pendingScan = promise
    let timeout = DispatchWorkItem { [weak self] in
      guard let self else { return }
      self.finish(self.scanning ? "completed" : "unavailable")
    }
    deadline = timeout
    DispatchQueue.main.asyncAfter(deadline: .now() + .seconds(min(10, max(1, seconds))), execute: timeout)
    startWhenReady()
  }

  func stop() {
    lookupCandidates.removeAll()
    finishStatus(overriding: "unavailable")
    finish("cancelled")
    finishGatt("cancelled")
  }

  func discoverGatt(selection: String, promise: Promise) {
    guard UIApplication.shared.applicationState == .active,
          gatt == nil, pendingScan == nil, releasing == nil else {
      resolveGatt(promise, reason: "unavailable")
      return
    }
    let candidate = lookupCandidates[selection]
    lookupCandidates.removeAll()
    guard let candidate,
          ProcessInfo.processInfo.systemUptime < lookupExpiry,
          central.state == .poweredOn,
          let peripheral = central.retrieveConnectedPeripherals(withServices: [Self.connectedService])
            .first(where: { $0.identifier == candidate && Self.isWatch($0.name) }) else {
      resolveGatt(promise, reason: "expired")
      return
    }
    let session = GattSession(peripheral, promise)
    gatt = session
    let timeout = DispatchWorkItem { [weak self] in self?.finishGatt("timeout") }
    session.deadline = timeout
    DispatchQueue.main.asyncAfter(deadline: .now() + 15, execute: timeout)
    central.connect(peripheral, options: nil)
  }

  private func resolveGatt(_ promise: Promise, reason: String, metadata: [[String: Any]] = []) {
    promise.resolve(["reason": reason, "services": metadata] as [String: Any])
  }

  private func finishGatt(_ reason: String, cancelConnection: Bool = true) {
    guard let session = gatt else { return }
    gatt = nil
    session.deadline?.cancel()
    session.peripheral.delegate = nil
    if cancelConnection && central.state == .poweredOn {
      releasing = session.peripheral
      central.cancelPeripheralConnection(session.peripheral)
    }
    resolveGatt(session.promise, reason: reason, metadata: session.metadata)
  }

  func centralManager(_ central: CBCentralManager, didConnect peripheral: CBPeripheral) {
    if releasing === peripheral {
      central.cancelPeripheralConnection(peripheral)
      return
    }
    guard gatt?.peripheral === peripheral else { return }
    guard UIApplication.shared.applicationState == .active else {
      finishGatt("cancelled")
      return
    }
    peripheral.delegate = self
    peripheral.discoverServices(nil)
  }

  func centralManager(_ central: CBCentralManager, didFailToConnect peripheral: CBPeripheral, error: Error?) {
    if releasing === peripheral { releasing = nil }
    if gatt?.peripheral === peripheral { finishGatt("failed", cancelConnection: false) }
  }

  func centralManager(_ central: CBCentralManager, didDisconnectPeripheral peripheral: CBPeripheral, error: Error?) {
    if releasing === peripheral { releasing = nil }
    if gatt?.peripheral === peripheral { finishGatt("failed", cancelConnection: false) }
  }

  func peripheral(_ peripheral: CBPeripheral, didDiscoverServices error: Error?) {
    guard let session = gatt, session.peripheral === peripheral else { return }
    guard error == nil, let services = peripheral.services else { finishGatt("failed"); return }
    session.metadata = services.map { ["uuid": $0.uuid.uuidString, "characteristics": [[String: Any]]()] as [String: Any] }
    session.remainingServices = services[...]
    discoverNext(session)
  }

  private func discoverNext(_ session: GattSession) {
    guard UIApplication.shared.applicationState == .active else { finishGatt("cancelled"); return }
    guard let service = session.remainingServices.first else { finishGatt("completed"); return }
    session.peripheral.discoverCharacteristics(nil, for: service)
  }

  func peripheral(_ peripheral: CBPeripheral, didDiscoverCharacteristicsFor service: CBService, error: Error?) {
    guard let session = gatt, session.peripheral === peripheral,
          session.remainingServices.first === service else { return }
    guard error == nil, let characteristics = service.characteristics else { finishGatt("failed"); return }
    let entries = characteristics.map { characteristic -> [String: Any] in
      let flags = characteristic.properties
      var properties: [String] = []
      if flags.contains(.read) { properties.append("Read") }
      if flags.contains(.write) { properties.append("Write") }
      if flags.contains(.writeWithoutResponse) { properties.append("Write Without Response") }
      if flags.contains(.notify) || flags.contains(.notifyEncryptionRequired) { properties.append("Notify") }
      if flags.contains(.indicate) || flags.contains(.indicateEncryptionRequired) { properties.append("Indicate") }
      return ["uuid": characteristic.uuid.uuidString, "properties": properties]
    }
    let index = session.metadata.count - session.remainingServices.count
    session.metadata[index]["characteristics"] = entries
    session.remainingServices = session.remainingServices.dropFirst()
    discoverNext(session)
  }

  private func startWhenReady() {
    guard pendingScan != nil else { return }
    if UIApplication.shared.applicationState == .background {
      finish("cancelled")
      return
    }
    switch central.state {
    case .poweredOn:
      guard !scanning else { return }
      scanning = true
      central.scanForPeripherals(withServices: nil, options: [CBCentralManagerScanOptionAllowDuplicatesKey: false])
    case .unknown, .resetting:
      break
    default:
      finish("unavailable")
    }
  }

  private func finishStatus(overriding stateOverride: String? = nil) {
    guard let completion = pendingStatus else { return }
    statusDeadline?.cancel()
    statusDeadline = nil
    pendingStatus = nil
    completion(stateOverride ?? state)
  }

  private func finish(_ reason: String) {
    guard let promise = pendingScan else { return }
    deadline?.cancel()
    deadline = nil
    if scanning && central.isScanning { central.stopScan() }
    scanning = false
    pendingScan = nil
    let results = devices.values.sorted {
      ($0["rssi"] as? Int ?? Int.min) > ($1["rssi"] as? Int ?? Int.min)
    }
    devices.removeAll()
    promise.resolve(["state": state, "reason": reason, "devices": results] as [String: Any])
  }

  func centralManagerDidUpdateState(_ central: CBCentralManager) {
    if central.state != .poweredOn {
      lookupCandidates.removeAll()
      releasing = nil
      finishGatt("unavailable", cancelConnection: false)
    }
    if central.state != .unknown && central.state != .resetting { finishStatus() }
    if scanning && central.state != .poweredOn { finish("unavailable") }
    else { startWhenReady() }
  }

  func centralManager(
    _ central: CBCentralManager,
    didDiscover peripheral: CBPeripheral,
    advertisementData: [String: Any],
    rssi RSSI: NSNumber
  ) {
    guard pendingScan != nil, scanning else { return }
    let id = peripheral.identifier
    guard devices[id] != nil || devices.count < 50 else { return }
    let services = (advertisementData[CBAdvertisementDataServiceUUIDsKey] as? [CBUUID] ?? []) +
      (advertisementData[CBAdvertisementDataOverflowServiceUUIDsKey] as? [CBUUID] ?? [])
    var result = devices[id] ?? ["id": String(devices.count + 1), "services": [String]()]
    let previous = result["services"] as? [String] ?? []
    result["services"] = Array(Set(previous + services.map { $0.uuidString })).sorted()
    if let name = advertisementData[CBAdvertisementDataLocalNameKey] as? String ?? peripheral.name {
      result["name"] = name
    }
    if RSSI.intValue != 127 { result["rssi"] = RSSI.intValue }
    devices[id] = result
  }
}
