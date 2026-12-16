import { Check, Circle } from 'lucide-react';
import { evaluatePassword } from '../services/passwordUtils';

function PasswordStrength({ password }) {
  if (!password) return null;

  const { checks, label, barClass, bars } = evaluatePassword(password);

  return (
    <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
      <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-600">
        <span>Password Strength</span>
        <span>{label}</span>
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {[1, 2, 3, 4].map((index) => (
          <div
            key={index}
            className={`h-1.5 rounded-full transition-colors ${
              index <= bars ? barClass : 'bg-slate-200'
            }`}
          />
        ))}
      </div>
      <ul className="mt-2.5 grid grid-cols-1 gap-1 sm:grid-cols-2">
        {checks.map((rule) => (
          <li
            key={rule.key}
            className={`flex items-center gap-1.5 text-xs ${
              rule.met ? 'font-medium text-emerald-700' : 'text-slate-500'
            }`}
          >
            {rule.met ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Circle className="h-3 w-3 text-slate-400" />
            )}
            <span>{rule.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default PasswordStrength;
