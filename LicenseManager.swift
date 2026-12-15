import Foundation
import Security

/// Minimal example for a Swift iOS app.
/// Keep the device identifier in Keychain so it survives ordinary app reinstalls.
enum LicenseManager {
    static let activationURL = URL(string: "https://YOUR-VERCEL-DOMAIN.vercel.app/api/activate")!

    static func activate(key: String) async throws -> ActivationResponse {
        var request = URLRequest(url: activationURL)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = try JSONEncoder().encode(ActivationRequest(
            key: key,
            device_id: try deviceIdentifier()
        ))
        let (data, response) = try await URLSession.shared.data(for: request)
        guard let http = response as? HTTPURLResponse else { throw LicenseError.server }
        let result = try JSONDecoder().decode(ActivationResponse.self, from: data)
        guard http.statusCode == 200, result.valid else {
            throw LicenseError.rejected(result.message)
        }
        return result
    }

    private static func deviceIdentifier() throws -> String {
        let service = Bundle.main.bundleIdentifier ?? "NOVA.License"
        let account = "persistent-device-id"
        if let existing = keychainRead(service: service, account: account) { return existing }
        let value = UUID().uuidString
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
            kSecValueData as String: Data(value.utf8),
            kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        ]
        let status = SecItemAdd(query as CFDictionary, nil)
        if status == errSecSuccess { return value }
        if status == errSecDuplicateItem, let existing = keychainRead(service: service, account: account) { return existing }
        throw LicenseError.keychain(status)
    }

    private static func keychainRead(service: String, account: String) -> String? {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne
        ]
        var item: CFTypeRef?
        guard SecItemCopyMatching(query as CFDictionary, &item) == errSecSuccess,
              let data = item as? Data else { return nil }
        return String(data: data, encoding: .utf8)
    }
}

struct ActivationRequest: Encodable {
    let key: String
    let device_id: String
}

struct ActivationResponse: Decodable {
    let valid: Bool
    let message: String
    let expires_at: Date?
}

enum LicenseError: Error {
    case server
    case rejected(String)
    case keychain(OSStatus)
}