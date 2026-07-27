
document.addEventListener('DOMContentLoaded', () => {
  
  const CHAR_SETS = {
    uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    lowercase: 'abcdefghijklmnopqrstuvwxyz',
    numbers: '0123456789',
    symbols: '!@#$%^&*()_+-=[]{}|;:,.<>?',
    ambiguous: /[il1O0I]/g
  };
  const passwordDisplay = document.getElementById('passwordDisplay');
  const copyBtn = document.getElementById('copyBtn');
  const copyTooltip = document.getElementById('copyTooltip');
  const regenerateBtn = document.getElementById('regenerateBtn');
  const generateBtn = document.getElementById('generateBtn');
  const lengthSlider = document.getElementById('lengthSlider');
  const lengthValue = document.getElementById('lengthValue');
  
  const incUppercase = document.getElementById('incUppercase');
  const incLowercase = document.getElementById('incLowercase');
  const incNumbers = document.getElementById('incNumbers');
  const incSymbols = document.getElementById('incSymbols');
  const excAmbiguous = document.getElementById('excAmbiguous');

  const strengthText = document.getElementById('strengthText');
  const entropyBadge = document.getElementById('entropyBadge');
  const bars = [
    document.getElementById('bar1'),
    document.getElementById('bar2'),
    document.getElementById('bar3'),
    document.getElementById('bar4')
  ];

  const historyList = document.getElementById('historyList');
  const clearHistoryBtn = document.getElementById('clearHistoryBtn');
  const toast = document.getElementById('toast');

  let history = [];

  function getSecureRandomInt(min, max) {
    const range = max - min + 1;
    const bytesNeeded = Math.ceil(Math.log2(range) / 8);
    const maxValidValue = Math.floor(Math.pow(256, bytesNeeded) / range) * range - 1;
    const randomBytes = new Uint8Array(bytesNeeded);

    let randomValue;
    do {
      window.crypto.getRandomValues(randomBytes);
      randomValue = 0;
      for (let i = 0; i < bytesNeeded; i++) {
        randomValue = (randomValue << 8) + randomBytes[i];
      }
    } while (randomValue > maxValidValue);

    return min + (randomValue % range);
  }

  function generatePassword() {
    let pool = '';
    const length = parseInt(lengthSlider.value);
    const guaranteedChars = [];

    if (!incUppercase.checked && !incLowercase.checked && !incNumbers.checked && !incSymbols.checked) {
      incLowercase.checked = true;
    }

    if (incUppercase.checked) {
      let set = CHAR_SETS.uppercase;
      if (excAmbiguous.checked) set = set.replace(CHAR_SETS.ambiguous, '');
      pool += set;
      guaranteedChars.push(set[getSecureRandomInt(0, set.length - 1)]);
    }

    if (incLowercase.checked) {
      let set = CHAR_SETS.lowercase;
      if (excAmbiguous.checked) set = set.replace(CHAR_SETS.ambiguous, '');
      pool += set;
      guaranteedChars.push(set[getSecureRandomInt(0, set.length - 1)]);
    }

    if (incNumbers.checked) {
      let set = CHAR_SETS.numbers;
      if (excAmbiguous.checked) set = set.replace(CHAR_SETS.ambiguous, '');
      pool += set;
      guaranteedChars.push(set[getSecureRandomInt(0, set.length - 1)]);
    }

    if (incSymbols.checked) {
      let set = CHAR_SETS.symbols;
      if (excAmbiguous.checked) set = set.replace(CHAR_SETS.ambiguous, '');
      pool += set;
      guaranteedChars.push(set[getSecureRandomInt(0, set.length - 1)]);
    }

    if (pool.length === 0) pool = CHAR_SETS.lowercase;

    let password = [...guaranteedChars];

  
    for (let i = password.length; i < length; i++) {
      const randomIndex = getSecureRandomInt(0, pool.length - 1);
      password.push(pool[randomIndex]);
    }

    for (let i = password.length - 1; i > 0; i--) {
      const j = getSecureRandomInt(0, i);
      [password[i], password[j]] = [password[j], password[i]];
    }

    const finalPassword = password.join('');
    passwordDisplay.textContent = finalPassword;
    calculateStrength(finalPassword, pool.length);
    addToHistory(finalPassword);
  }

  function calculateStrength(password, poolSize) {
    const length = password.length;

    const entropy = Math.round(length * Math.log2(Math.max(poolSize, 2)));
    entropyBadge.textContent = `${entropy} bits`;

    let score = 0;
    let label = 'Too Weak';
    let color = 'var(--strength-critical)';

    if (entropy < 30 || length < 8) {
      score = 1;
      label = 'Too Weak';
      color = 'var(--strength-critical)';
    } else if (entropy < 50 || length < 10) {
      score = 2;
      label = 'Weak';
      color = 'var(--strength-weak)';
    } else if (entropy < 70 || length < 14) {
      score = 3;
      label = 'Medium';
      color = 'var(--strength-medium)';
    } else if (entropy < 90) {
      score = 4;
      label = 'Strong';
      color = 'var(--strength-strong)';
    } else {
      score = 4;
      label = 'Very Strong';
      color = 'var(--strength-secure)';
    }

    strengthText.textContent = label;
    strengthText.style.color = color;


    bars.forEach((bar, index) => {
      if (index < score) {
        bar.style.backgroundColor = color;
      } else {
        bar.style.backgroundColor = 'var(--surface-border)';
      }
    });
  }

  function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
      showToast('Copied to clipboard!');
      copyTooltip.textContent = 'Copied!';
      setTimeout(() => copyTooltip.textContent = 'Copy', 2000);
    }).catch(err => {
      console.error('Copy failed: ', err);
    });
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.remove('hidden');
    setTimeout(() => {
      toast.classList.add('hidden');
    }, 2000);
  }


  function addToHistory(password) {
    if (history.includes(password)) return;
    history.unshift(password);
    if (history.length > 5) history.pop();
    renderHistory();
  }

  function renderHistory() {
    historyList.innerHTML = '';
    if (history.length === 0) {
      historyList.innerHTML = '<li style="color: var(--text-muted); font-size: 0.8rem;">No recent passwords generated.</li>';
      return;
    }

    history.forEach(pwd => {
      const li = document.createElement('li');
      li.className = 'history-item';
      li.innerHTML = `
        <span>${escapeHtml(pwd)}</span>
        <svg class="history-copy-icon" viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none">
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
        </svg>
      `;
      li.querySelector('.history-copy-icon').addEventListener('click', () => copyToClipboard(pwd));
      historyList.appendChild(li);
    });
  }

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' })[m]);
  }

  lengthSlider.addEventListener('input', (e) => {
    lengthValue.textContent = e.target.value;
    generatePassword();
  });

  [incUppercase, incLowercase, incNumbers, incSymbols, excAmbiguous].forEach(input => {
    input.addEventListener('change', generatePassword);
  });

  generateBtn.addEventListener('click', generatePassword);
  regenerateBtn.addEventListener('click', generatePassword);

  copyBtn.addEventListener('click', () => {
    copyToClipboard(passwordDisplay.textContent);
  });

  clearHistoryBtn.addEventListener('click', () => {
    history = [];
    renderHistory();
  });

  generatePassword();
});
