import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Zap, Check, ArrowRight } from "lucide-react";
import useAuthStore from "../../store/useAuthStore";
import toast from "react-hot-toast";

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register, isLoading } = useAuthStore();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [showPass, setShowPass] = useState(false);

  const passwordStrength = (pwd) => {
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;
    return score;
  };

  const strength = passwordStrength(form.password);
  const strengthLabel = ["", "Weak", "Fair", "Good", "Strong"][strength];
  const strengthColor = ["", "bg-red-400", "bg-amber-400", "bg-yellow-400", "bg-emerald-400"][strength];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) {
      toast.error("Passwords don't match");
      return;
    }
    if (form.password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    const result = await register(form.name, form.email, form.password);
    if (result.success) {
      toast.success("Welcome to SkillSwap! 🎉");
      navigate("/dashboard");
    } else {
      toast.error(result.message);
    }
  };

  const perks = [
    "Connect with skilled people worldwide",
    "Exchange knowledge, no money needed",
    "Earn credits by teaching others",
    "Build your reputation & portfolio",
  ];

  return (
    <div className="min-h-screen bg-gradient-hero flex">
      {/* Left */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 bg-primary-900 p-12 text-white">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
            <Zap size={20} className="fill-white text-white" />
          </div>
          <span className="font-display font-bold text-2xl">SkillSwap</span>
        </div>

        <div className="space-y-6">
          <h1 className="text-4xl font-display font-bold leading-tight">
            Start your skill exchange journey today
          </h1>
          <ul className="space-y-4">
            {perks.map((perk) => (
              <li key={perk} className="flex items-center gap-3">
                <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
                  <Check size={12} className="text-white" />
                </div>
                <span className="text-primary-100">{perk}</span>
              </li>
            ))}
          </ul>
          <div className="bg-white/10 rounded-2xl p-5">
            <p className="text-sm text-primary-100 italic">
              "I learned React in 3 weeks by trading my Python skills. SkillSwap is genuinely amazing!"
            </p>
            <p className="text-white font-semibold mt-3 text-sm">— Ayush R., Full-Stack Developer</p>
          </div>
        </div>

        <p className="text-primary-300 text-sm">© {new Date().getFullYear()} SkillSwap</p>
      </div>

      {/* Right */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12 overflow-y-auto">
        <div className="w-full max-w-md animate-slide-up">
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="w-9 h-9 bg-gradient-to-br from-primary-500 to-accent-500 rounded-xl flex items-center justify-center">
              <Zap size={16} className="text-white fill-white" />
            </div>
            <span className="font-display font-bold text-xl">SkillSwap</span>
          </div>

          <div className="mb-8">
            <h2 className="text-3xl font-display font-bold text-neutral-900">Create account</h2>
            <p className="text-neutral-500 mt-2">Join thousands of learners and teachers</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Full Name</label>
              <input
                id="name"
                type="text"
                className="input"
                placeholder="Your full name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>

            <div>
              <label className="label">Email address</label>
              <input
                id="reg-email"
                type="email"
                className="input"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input
                  id="reg-password"
                  type={showPass ? "text" : "password"}
                  className="input pr-10"
                  placeholder="At least 6 characters"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {form.password && (
                <div className="mt-2 flex items-center gap-2">
                  <div className="flex-1 h-1.5 bg-neutral-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${strengthColor}`}
                      style={{ width: `${(strength / 4) * 100}%` }}
                    />
                  </div>
                  <span className="text-xs text-neutral-500">{strengthLabel}</span>
                </div>
              )}
            </div>

            <div>
              <label className="label">Confirm Password</label>
              <input
                id="confirm-password"
                type="password"
                className={`input ${form.confirm && form.confirm !== form.password ? "input-error" : ""}`}
                placeholder="Repeat your password"
                value={form.confirm}
                onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                required
              />
              {form.confirm && form.confirm !== form.password && (
                <p className="text-xs text-red-500 mt-1">Passwords don't match</p>
              )}
            </div>

            <button
              id="register-submit"
              type="submit"
              disabled={isLoading}
              className="btn-primary btn-lg w-full mt-2"
            >
              {isLoading ? "Creating account..." : (
                <>Create Account <ArrowRight size={16} /></>
              )}
            </button>
          </form>

          <p className="text-xs text-center text-neutral-400 mt-4">
            By registering, you agree to our Terms of Service.
          </p>

          <p className="text-center text-sm text-neutral-500 mt-5">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-primary-600">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
