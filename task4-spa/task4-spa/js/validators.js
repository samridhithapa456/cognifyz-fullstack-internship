// Pure validation functions. They never touch the page, so they can be tested in Node.
// Each check returns '' when the value is fine, or a message explaining what to fix.
(function (root) {
  const COMMON_PASSWORDS = ['password', 'password1', 'password123', '12345678', '123456789',
    'qwerty123', 'iloveyou', 'admin123', 'welcome1', 'letmein1', 'abc12345', 'passw0rd'];
  const RESERVED_USERNAMES = ['admin', 'root', 'support', 'streakly', 'cognifyz'];

  function checkName(v) {
    v = v.trim();
    if (!v) return 'Enter your full name.';
    if (!/^[A-Za-z][A-Za-z .'-]{1,49}$/.test(v)) return 'Use 2 to 50 letters. Spaces, dots, hyphens and apostrophes are allowed.';
    return '';
  }

  function checkUsername(v) {
    v = v.trim();
    if (!v) return 'Choose a username.';
    if (!/^[A-Za-z][A-Za-z0-9_]{3,15}$/.test(v)) return 'Use 4 to 16 characters: letters, numbers or underscores, starting with a letter.';
    if (RESERVED_USERNAMES.includes(v.toLowerCase())) return 'That username is taken. Try another.';
    return '';
  }

  function checkEmail(v) {
    v = v.trim();
    if (!v) return 'Enter your email address.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'Enter a valid email, like name@example.com.';
    return '';
  }

  // today is a parameter so the function can be tested with a fixed date
  function checkDob(v, today) {
    if (!v) return 'Enter your date of birth.';
    const d = new Date(v + 'T00:00:00');
    if (isNaN(d)) return 'Enter a valid date.';
    const now = today || new Date();
    if (d > now) return 'Date of birth cannot be in the future.';
    let age = now.getFullYear() - d.getFullYear();
    const m = now.getMonth() - d.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
    if (age < 16) return 'You must be at least 16 to sign up.';
    if (age > 110) return 'Enter a valid date of birth.';
    return '';
  }

  // The five visible rules, in the order they appear in the checklist
  function passwordRules(pw) {
    return [
      { id: 'len',    label: 'At least 8 characters', ok: pw.length >= 8 },
      { id: 'upper',  label: 'One uppercase letter',  ok: /[A-Z]/.test(pw) },
      { id: 'lower',  label: 'One lowercase letter',  ok: /[a-z]/.test(pw) },
      { id: 'number', label: 'One number',            ok: /[0-9]/.test(pw) },
      { id: 'symbol', label: 'One symbol, like ! or #', ok: /[^A-Za-z0-9]/.test(pw) }
    ];
  }

  function isCommon(pw) {
    return COMMON_PASSWORDS.includes(pw.toLowerCase());
  }

  // ctx = { username, email }. True if the password contains either one.
  function containsPersonal(pw, ctx) {
    const low = pw.toLowerCase();
    const user = ((ctx && ctx.username) || '').trim().toLowerCase();
    const local = (((ctx && ctx.email) || '').split('@')[0] || '').trim().toLowerCase();
    return (user.length >= 3 && low.includes(user)) || (local.length >= 3 && low.includes(local));
  }

  // score: 0 (too weak) to 4 (strong)
  function passwordStrength(pw, ctx) {
    const labels = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'];
    if (!pw) return { score: 0, label: labels[0] };
    const classes = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter(r => r.test(pw)).length;
    let score = 0;
    if (pw.length >= 8) score++;
    if (pw.length >= 12) score++;
    if (classes >= 3) score++;
    if (classes === 4) score++;
    // Weak habits cap the score no matter how long the password is
    if (pw.length < 8 || isCommon(pw) || containsPersonal(pw, ctx)) score = Math.min(score, 1);
    return { score: score, label: labels[score] };
  }

  function checkPassword(pw, ctx) {
    if (!pw) return 'Create a password.';
    const missing = passwordRules(pw).filter(r => !r.ok).map(r => r.label.toLowerCase());
    if (missing.length) return 'Still needed: ' + missing.join(', ') + '.';
    if (isCommon(pw)) return 'That password is too common. Pick something less guessable.';
    if (containsPersonal(pw, ctx)) return 'Do not include your username or email name in the password.';
    return '';
  }

  function checkConfirm(pw, confirm) {
    if (!confirm) return 'Type your password again.';
    if (pw !== confirm) return 'The passwords do not match.';
    return '';
  }

  const api = { checkName, checkUsername, checkEmail, checkDob, passwordRules,
                passwordStrength, checkPassword, checkConfirm };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;   // Node (tests)
  else root.Validators = api;                                                  // browser
})(typeof window !== 'undefined' ? window : this);
