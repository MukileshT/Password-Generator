import os
import sys
import secrets
import string
from pathlib import Path
import webview
from flask import Flask, request, jsonify, render_template
from flask_cors import CORS
from threading import Thread
from models import db, PasswordEntry
from crypto_utils import encrypt_password, decrypt_password

def resource_path(relative_path):
    """ Get absolute path to resource, works for dev and for PyInstaller """
    try:
        base_path = sys._MEIPASS
    except Exception:
        base_path = os.path.abspath(".")
    return os.path.join(base_path, relative_path)


def persistent_path(filename: str) -> str:
    """Keep local app data next to the source file or packaged executable."""
    if getattr(sys, "frozen", False):
        base_dir = Path(sys.executable).resolve().parent
    else:
        base_dir = Path(__file__).resolve().parent
    return (base_dir / filename).as_posix()

app = Flask(__name__, 
            template_folder=resource_path('templates'),
            static_folder=resource_path('static'))

# Use a stable path so the vault survives folder changes and packaging.
app.config['SQLALCHEMY_DATABASE_URI'] = f"sqlite:///{persistent_path('vault.db')}"
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
CORS(app)

db.init_app(app)

with app.app_context():
    db.create_all()

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/generate', methods=['POST'])
def generate():
    data = request.json
    length = data.get('length', 16)
    use_upper = data.get('upper', True)
    use_lower = data.get('lower', True)
    use_digits = data.get('digits', True)
    use_symbols = data.get('symbols', True)
    
    chars = ""
    if use_upper: chars += string.ascii_uppercase
    if use_lower: chars += string.ascii_lowercase
    if use_digits: chars += string.digits
    if use_symbols: chars += string.punctuation
    
    if not chars:
        return jsonify({"error": "No character types selected!"}), 400
    
    password = "".join(secrets.choice(chars) for _ in range(length))
    return jsonify({"password": password})

@app.route('/save', methods=['POST'])
def save_password():
    data = request.json
    site_name = data.get('site_name')
    username = data.get('username')
    password = data.get('password')
    master_password = data.get('master_password')
    
    if not all([site_name, username, password, master_password]):
        return jsonify({"error": "All fields are required!"}), 400

    encrypted = encrypt_password(password, master_password)
    entry = PasswordEntry(site_name=site_name, username=username, encrypted_password=encrypted)
    db.session.add(entry)
    db.session.commit()
    
    return jsonify({"message": "Password saved safely!"})

@app.route('/vault', methods=['POST'])
def get_vault():
    data = request.json
    master_password = data.get('master_password')
    
    entries = PasswordEntry.query.order_by(PasswordEntry.created_at.desc()).all()
    results = []
    
    for entry in entries:
        decrypted = decrypt_password(entry.encrypted_password, master_password)
        if decrypted:
            results.append({
                **entry.to_dict(),
                "password": decrypted
            })
        else:
            # If decryption fails, the master password might be wrong for this entry or it's corrupted.
            # For simplicity, we just won't decrypt it here if the key is wrong.
            results.append({
                **entry.to_dict(),
                "password": "Decryption failed (Wrong Master Password?)"
            })
            
    return jsonify(results)

@app.route('/export', methods=['POST'])
def export_vault():
    data = request.json
    master_password = data.get('master_password')
    
    entries = PasswordEntry.query.all()
    vault_data = []
    for entry in entries:
        decrypted = decrypt_password(entry.encrypted_password, master_password)
        if decrypted:
           vault_data.append({
               "site": entry.site_name,
               "user": entry.username,
               "pass": decrypted
           })
    
    return jsonify({"vault": vault_data})

@app.route('/import', methods=['POST'])
def import_vault():
    data = request.json
    master_password = data.get('master_password')
    imported_data = data.get('vault', [])
    
    for item in imported_data:
        encrypted = encrypt_password(item['pass'], master_password)
        entry = PasswordEntry(site_name=item['site'], username=item['user'], encrypted_password=encrypted)
        db.session.add(entry)
    
    db.session.commit()
    return jsonify({"message": f"Successfully imported {len(imported_data)} passwords."})

def run_server():
    app.run(host='127.0.0.1', port=5000, debug=False, threaded=True)

if __name__ == '__main__':
    # Start Flask in a separate thread
    t = Thread(target=run_server)
    t.daemon = True
    t.start()
    
    # Create and start the webview window
    webview.create_window('Aegis Vault', 'http://127.0.0.1:5000', width=1100, height=800)
    webview.start()
