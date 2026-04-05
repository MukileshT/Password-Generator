document.addEventListener('DOMContentLoaded', () => {
    const genPasswordInput = document.getElementById('generated-password');
    const lengthRange = document.getElementById('length-range');
    const lengthVal = document.getElementById('length-val');
    const copyBtn = document.getElementById('copy-btn');
    const refreshBtn = document.getElementById('refresh-btn');
    
    // Checkboxes
    const upperCheck = document.getElementById('upper');
    const lowerCheck = document.getElementById('lower');
    const digitsCheck = document.getElementById('digits');
    const symbolsCheck = document.getElementById('symbols');
    
    // Save Form
    const siteNameInput = document.getElementById('site-name');
    const userNameInput = document.getElementById('user-name');
    const masterKeyInput = document.getElementById('master-key');
    const saveBtn = document.getElementById('save-btn');
    
    // Vault
    const viewVaultBtn = document.getElementById('view-vault-btn');
    const vaultItemsContainer = document.getElementById('vault-items');
    const exportBtn = document.getElementById('export-vault-btn');
    const importFile = document.getElementById('import-vault-file');
    
    const toast = document.getElementById('toast');

    // Update length value display
    lengthRange.addEventListener('input', () => {
        lengthVal.textContent = lengthRange.value;
    });

    // Show Toast
    function showToast(message) {
        toast.textContent = message;
        toast.className = 'toast show';
        setTimeout(() => toast.className = 'toast', 3000);
    }

    // Generate Password
    async function generatePassword() {
        const payload = {
            length: parseInt(lengthRange.value),
            upper: upperCheck.checked,
            lower: lowerCheck.checked,
            digits: digitsCheck.checked,
            symbols: symbolsCheck.checked
        };

        try {
            const response = await fetch('/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await response.json();
            if (data.password) {
                genPasswordInput.value = data.password;
            } else {
                showToast(data.error || "Generation failed.");
            }
        } catch (err) {
            showToast("Failed to connect to server.");
        }
    }

    // Initial generation
    generatePassword();

    refreshBtn.addEventListener('click', generatePassword);
    
    // Copy to clipboard
    copyBtn.addEventListener('click', () => {
        if (!genPasswordInput.value) return;
        navigator.clipboard.writeText(genPasswordInput.value);
        showToast("Password copied to clipboard!");
    });

    // Save Password
    saveBtn.addEventListener('click', async () => {
        const payload = {
            site_name: siteNameInput.value,
            username: userNameInput.value,
            password: genPasswordInput.value,
            master_password: masterKeyInput.value
        };

        if (!payload.master_password) {
            showToast("Master password is required!");
            return;
        }

        try {
            const response = await fetch('/save', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await response.json();
            showToast(data.message || data.error);
            if (response.ok) {
                siteNameInput.value = '';
                userNameInput.value = '';
            }
        } catch (err) {
            showToast("Failed to save password.");
        }
    });

    // Fetch Vault
    async function fetchVault() {
        const masterPassword = masterKeyInput.value;
        if (!masterPassword) {
            showToast("Enter master password to unlock vault.");
            return;
        }

        try {
            const response = await fetch('/vault', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ master_password: masterPassword })
            });
            const data = await response.json();
            
            displayVault(data);
        } catch (err) {
            showToast("Failed to fetch vault.");
        }
    }

    function displayVault(items) {
        vaultItemsContainer.innerHTML = '';
        if (items.length === 0) {
            vaultItemsContainer.innerHTML = '<p class="empty-msg">Vault is empty.</p>';
            return;
        }

        items.forEach(item => {
            const el = document.createElement('div');
            el.className = 'vault-item';
            el.innerHTML = `
                <div class="item-info">
                    <h4>${item.site_name}</h4>
                    <p>${item.username} • Created: ${item.created_at}</p>
                </div>
                <div class="item-pass">
                    <code>${item.password}</code>
                    <button class="secondary-btn copy-item-btn" data-pass="${item.password}">Copy</button>
                </div>
            `;
            vaultItemsContainer.appendChild(el);
        });

        // Add event listeners to copy buttons in the list
        document.querySelectorAll('.copy-item-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                navigator.clipboard.writeText(btn.getAttribute('data-pass'));
                showToast("Copied to clipboard!");
            });
        });
    }

    viewVaultBtn.addEventListener('click', fetchVault);

    // Export Vault
    exportBtn.addEventListener('click', async () => {
        const masterPassword = masterKeyInput.value;
        if (!masterPassword) {
            showToast("Enter master password to export.");
            return;
        }

        try {
            const response = await fetch('/export', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ master_password: masterPassword })
            });
            const data = await response.json();
            
            const blob = new Blob([JSON.stringify(data.vault, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `aegis-vault-export-${new Date().getTime()}.json`;
            a.click();
            showToast("Vault exported successfully.");
        } catch (err) {
            showToast("Failed to export vault.");
        }
    });

    // Import Vault
    importFile.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const masterPassword = masterKeyInput.value;
        if (!masterPassword) {
            showToast("Enter master password to import.");
            return;
        }

        const reader = new FileReader();
        reader.onload = async (event) => {
            try {
                const vaultData = JSON.parse(event.target.result);
                const response = await fetch('/import', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        master_password: masterPassword,
                        vault: vaultData
                    })
                });
                const data = await response.json();
                showToast(data.message);
                fetchVault(); // Refresh
            } catch (err) {
                showToast("Failed to import vault. Invalid file format?");
            }
        };
        reader.readAsText(file);
    });
});
