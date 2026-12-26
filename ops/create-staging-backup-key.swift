import Foundation
import Security

let service = "CYB staging daily backup v1"
let account = "cyb-staging-backup"
let query: [String: Any] = [
    kSecClass as String: kSecClassGenericPassword,
    kSecAttrService as String: service,
    kSecAttrAccount as String: account
]
let status = SecItemCopyMatching(query as CFDictionary, nil)
if status == errSecSuccess {
    print("Existing staging backup key retained.")
    exit(0)
}
guard status == errSecItemNotFound else { exit(1) }
var bytes = [UInt8](repeating: 0, count: 32)
guard SecRandomCopyBytes(kSecRandomDefault, bytes.count, &bytes) == errSecSuccess else { exit(1) }
var item = query
item[kSecValueData as String] = Data(bytes).base64EncodedData()
guard SecItemAdd(item as CFDictionary, nil) == errSecSuccess else { exit(1) }
print("Staging backup key created in macOS Keychain.")
