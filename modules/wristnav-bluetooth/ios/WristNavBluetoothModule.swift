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

private final class ForegroundScanner: NSObject, CBCentralManagerDelegate {
  private lazy var central = CBCentralManager(delegate: self, queue: .main, options: [
    CBCentralManagerOptionShowPowerAlertKey: false
  ])
  private var pendingStatus: Promise?
  private var statusDeadline: DispatchWorkItem?
  private var pendingScan: Promise?
  private var deadline: DispatchWorkItem?
  private var devices: [UUID: [String: Any]] = [:]
  private var scanning = false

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
    if UIApplication.shared.applicationState == .background {
      promise.resolve("unavailable")
      return
    }
    finishStatus()
    pendingStatus = promise
    if central.state != .unknown && central.state != .resetting {
      finishStatus()
    } else {
      let timeout = DispatchWorkItem { [weak self] in self?.finishStatus() }
      statusDeadline = timeout
      DispatchQueue.main.asyncAfter(deadline: .now() + 3, execute: timeout)
    }
  }

  func scan(seconds: Int, promise: Promise) {
    stop()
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
    finishStatus()
    finish("cancelled")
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

  private func finishStatus() {
    guard let promise = pendingStatus else { return }
    statusDeadline?.cancel()
    statusDeadline = nil
    pendingStatus = nil
    promise.resolve(state)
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
