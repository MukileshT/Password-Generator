# Aegis Vault | Secure Desktop Password Manager

A premium, glassmorphic desktop password generator and manager for Windows. Built with Python (Flask backend) and powered by **pywebview** for a native standalone window experience.

![Aegis Vault Logo](https://img.shields.io/badge/Aegis--Vault-Standalone--Desktop-cyan?style=for-the-badge)
![Security](https://img.shields.io/badge/Security-AES--256--Fernet-blue?style=for-the-badge)
![Encryption](https://img.shields.io/badge/Encryption-PBKDF2--HMAC-purple?style=for-the-badge)

## Features

-  **Standalone Interface**: Runs in its own dedicated window (not in a browser).
-  **Advanced Security**: All stored passwords are encrypted using **AES-256 (Fernet)** with keys derived via **PBKDF2-HMAC** and custom salts.
-  **Secure Generation**: Uses Python's `secrets` module for cryptographically secure randomness.
-  **Premium Design**: Modern aesthetic with dark mode, glassmorphism, and smooth animations.
-  **Zero-Install Portable .exe**: Bunlded into a single executable that runs anywhere.
-  **Vault Management**: View, copy, search, import, and export your vault seamlessly.
-  **Custom Constraints**: Customizable password generation with support for minimum 5 characters.

## Quick Start for Users

If you just want to use the software:
1.  Download the latest **`AegisVault.exe`** from the [dist/](dist/) folder.
2.  Double-click to launch
3.  The vault will automatically create its local database (`vault.db`) in the same folder.

## 🛠️ Setup for Developers

If you want to modify or run the source code:

1.  **Clone the Repository**:
    ```bash
    git clone https://github.com/MukileshT/Password-Generator.git
    cd Password-Generator
    ```
2.  **Create a Virtual Environment**:
    ```bash
    python -m venv venv
    venv\Scripts\activate
    ```
3.  **Install Dependencies**:
    ```bash
    pip install -r requirements.txt
    ```
4.  **Run the Application**:
    ```bash
    python app.py
    ```

## Building the Executable

To rebuild the standalone `.exe` using PyInstaller:
```bash
pyinstaller --noconfirm --onefile --windowed --add-data "templates;templates" --add-data "static;static" --name "AegisVault" app.py
```

## ⚠️ Security Warning ⚠️

**Important Note on Master Password:**
Aegis Vault uses your **Master Password** to derive the encryption key for your credentials. There is no password reset or recovery mechanism for the vault. If you lose your master password, your saved credentials cannot be decrypted.

---
Built with ❤️ by Mukilesh
