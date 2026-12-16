export const evaluatePassword = (password = '') => {
  const checks = [
    { key: 'length', label: '8+ characters', met: password.length >= 8 },
    { key: 'upper', label: 'Uppercase letter', met: /[A-Z]/.test(password) },
    { key: 'lower', label: 'Lowercase letter', met: /[a-z]/.test(password) },
    { key: 'number', label: 'Number (0-9)', met: /\d/.test(password) },
    { key: 'special', label: 'Special character', met: /[^A-Za-z0-9]/.test(password) },
  ];

  const metCount = checks.filter((item) => item.met).length;
  let label = 'Weak';
  let barClass = 'bg-red-500';
  let bars = 1;

  if (metCount === 3) {
    label = 'Fair';
    barClass = 'bg-amber-500';
    bars = 2;
  } else if (metCount === 4) {
    label = 'Good';
    barClass = 'bg-blue-500';
    bars = 3;
  } else if (metCount === 5 && password.length <= 72) {
    label = 'Strong';
    barClass = 'bg-emerald-500';
    bars = 4;
  }

  return {
    checks,
    label,
    barClass,
    bars,
    isValid: metCount === 5 && password.length >= 8 && password.length <= 72,
  };
};
