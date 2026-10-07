import { Link } from "react-router-dom";
import {
  Zap,
  ArrowRight,
  BookOpen,
  Users,
  Calendar,
  Star,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  Code,
  Palette,
  Languages,
  Music,
  TrendingUp,
  Cpu,
} from "lucide-react";
import useAuthStore from "../../store/useAuthStore";

const categories = [
  {
    icon: Code,
    name: "Development",
    desc: "React, Python, Node.js, Rust",
    color: "from-blue-500 to-indigo-600",
    bg: "bg-blue-50 text-blue-700",
  },
  {
    icon: Palette,
    name: "Design & UX",
    desc: "Figma, 3D Blender, UI Systems",
    color: "from-purple-500 to-pink-500",
    bg: "bg-purple-50 text-purple-700",
  },
  {
    icon: Languages,
    name: "Languages",
    desc: "Spanish, Japanese, French, ESL",
    color: "from-amber-500 to-orange-500",
    bg: "bg-amber-50 text-amber-700",
  },
  {
    icon: Music,
    name: "Music & Audio",
    desc: "Guitar, Music Production, Piano",
    color: "from-rose-500 to-red-500",
    bg: "bg-rose-50 text-rose-700",
  },
  {
    icon: TrendingUp,
    name: "Business & Growth",
    desc: "SEO, Product Marketing, Pitching",
    color: "from-emerald-500 to-teal-600",
    bg: "bg-emerald-50 text-emerald-700",
  },
  {
    icon: Cpu,
    name: "AI & Data Science",
    desc: "Prompting, PyTorch, Analytics",
    color: "from-cyan-500 to-blue-600",
    bg: "bg-cyan-50 text-cyan-700",
  },
];

const steps = [
  {
    number: "01",
    title: "List your skills & what you want to learn",
    desc: "Create your profile in 60 seconds. List skills you can teach and skills you're eager to master.",
    icon: BookOpen,
  },
  {
    number: "02",
    title: "Discover complementary matches",
    desc: "Our smart matching engine connects you with peers whose skills match your learning wishlist.",
    icon: Zap,
  },
  {
    number: "03",
    title: "Schedule sessions & exchange credits",
    desc: "Meet via 1-on-1 calls, earn Skill Credits for teaching, and spend credits to learn new passions.",
    icon: Calendar,
  },
];

const testimonials = [
  {
    name: "Sarah Chen",
    role: "Senior UX Designer",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150",
    quote: "I taught Figma prototyping and learned full-stack React in exchange. SkillSwap made leveling up effortless and fun!",
    skillPair: "Taught Figma ➔ Learned React",
  },
  {
    name: "David Miller",
    role: "Full-Stack Engineer",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150",
    quote: "No subscription fees or expensive tutors. Just genuine reciprocal learning with passionate makers from around the world.",
    skillPair: "Taught Python ➔ Learned Spanish",
  },
  {
    name: "Elena Rostova",
    role: "Digital Marketer & Pianist",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150",
    quote: "The Skill Credits system is brilliant. Teaching someone piano gives me the credits I need to learn Growth Marketing.",
    skillPair: "Taught Piano ➔ Learned SEO",
  },
];

export default function LandingPage() {
  const { isAuthenticated } = useAuthStore();

  return (
    <div className="min-h-screen bg-neutral-50/50 flex flex-col selection:bg-primary-100 selection:text-primary-800">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-32">
        <div className="absolute inset-0 -z-10 pointer-events-none">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[500px] bg-gradient-to-tr from-primary-200/40 via-purple-100/30 to-accent-100/40 rounded-full blur-3xl opacity-70" />
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary-50 border border-primary-200/60 text-primary-700 text-xs font-semibold uppercase tracking-wider mb-6 animate-fade-in">
            <Sparkles size={14} className="text-primary-500 animate-pulse" />
            Zero-Money Peer-to-Peer Learning
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-neutral-900 tracking-tight leading-[1.15] max-w-4xl mx-auto">
            Trade What You Know, <br />
            <span className="text-gradient">Master What You Desire.</span>
          </h1>

          <p className="mt-6 text-lg sm:text-xl text-neutral-600 max-w-2xl mx-auto leading-relaxed">
            SkillSwap is a collaborative community where skills are currency. Teach coding to learn design, share French to pick up guitar—no subscriptions required.
          </p>

          <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to={isAuthenticated ? "/dashboard" : "/register"}
              className="btn-primary btn-lg shadow-glow w-full sm:w-auto px-8 py-3.5 text-base gap-2.5 font-bold"
            >
              {isAuthenticated ? "Go to Dashboard" : "Start Swapping Today"}
              <ArrowRight size={18} />
            </Link>
            <Link
              to="/discover"
              className="btn-outline btn-lg w-full sm:w-auto px-8 py-3.5 text-base font-semibold"
            >
              Explore Skills Catalog
            </Link>
          </div>

          {/* Social Proof Badges */}
          <div className="mt-12 flex flex-wrap items-center justify-center gap-y-3 gap-x-8 text-xs font-medium text-neutral-500">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 size={16} className="text-emerald-500" />
              <span>3 Free Credits on Signup</span>
            </div>
            <div className="flex items-center gap-1.5">
              <ShieldCheck size={16} className="text-primary-500" />
              <span>Verified User Profiles & Reviews</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Star size={16} className="text-amber-500 fill-amber-500" />
              <span>4.9 / 5 Average Session Rating</span>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Categories */}
      <section className="py-16 bg-white border-y border-neutral-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12">
            <div>
              <p className="text-xs font-bold text-primary-600 uppercase tracking-widest">
                Endless Knowledge
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-neutral-900 mt-1">
                Explore In-Demand Categories
              </h2>
            </div>
            <Link
              to="/discover"
              className="mt-4 md:mt-0 text-sm font-semibold text-primary-600 hover:text-primary-700 flex items-center gap-1 group"
            >
              Browse all skills
              <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {categories.map((cat, idx) => {
              const Icon = cat.icon;
              return (
                <Link
                  key={idx}
                  to={`/discover?search=${encodeURIComponent(cat.name.split(" ")[0])}`}
                  className="card p-5 group hover:border-primary-200 hover:shadow-card-hover transition-all"
                >
                  <div className="flex items-start gap-4">
                    <div className={`p-3 rounded-xl ${cat.bg} flex-shrink-0 group-hover:scale-110 transition-transform`}>
                      <Icon size={24} />
                    </div>
                    <div>
                      <h3 className="font-bold text-base text-neutral-900 group-hover:text-primary-600 transition-colors">
                        {cat.name}
                      </h3>
                      <p className="text-xs text-neutral-500 mt-1 leading-normal">
                        {cat.desc}
                      </p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it Works */}
      <section className="py-20 bg-neutral-50/50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <p className="text-xs font-bold text-primary-600 uppercase tracking-widest">
              Simple & Intuitive
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-neutral-900 mt-2">
              How SkillSwap Works
            </h2>
            <p className="mt-3 text-neutral-600 text-sm sm:text-base">
              A balanced economy powered by reciprocal time credits. Everyone gives, everyone grows.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {steps.map((step, idx) => {
              const Icon = step.icon;
              return (
                <div key={idx} className="card p-7 relative flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-6">
                      <div className="w-12 h-12 rounded-2xl bg-primary-50 text-primary-600 flex items-center justify-center font-bold">
                        <Icon size={22} />
                      </div>
                      <span className="text-3xl font-extrabold text-neutral-200 font-display">
                        {step.number}
                      </span>
                    </div>
                    <h3 className="font-bold text-lg text-neutral-900 mb-2">
                      {step.title}
                    </h3>
                    <p className="text-sm text-neutral-600 leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 bg-white border-t border-neutral-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-neutral-900">
              Loved by Curious Minds
            </h2>
            <p className="mt-3 text-neutral-600 text-sm sm:text-base">
              Join thousands of creators, engineers, artists, and students learning from each other every day.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((t, idx) => (
              <div key={idx} className="card p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-1 text-amber-400 mb-4">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} size={14} className="fill-amber-400" />
                    ))}
                  </div>
                  <p className="text-sm text-neutral-700 italic leading-relaxed mb-6">
                    "{t.quote}"
                  </p>
                </div>
                <div>
                  <div className="px-2.5 py-1 bg-primary-50 rounded-lg text-[11px] font-semibold text-primary-700 inline-block mb-3">
                    {t.skillPair}
                  </div>
                  <div className="flex items-center gap-3">
                    <img
                      src={t.avatar}
                      alt={t.name}
                      className="w-10 h-10 rounded-full object-cover border border-neutral-200"
                    />
                    <div>
                      <h4 className="text-sm font-bold text-neutral-900">{t.name}</h4>
                      <p className="text-xs text-neutral-500">{t.role}</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="py-16 bg-gradient-to-br from-primary-600 via-primary-700 to-indigo-800 text-white relative overflow-hidden">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center relative z-10">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Ready to Unlock Your Next Superpower?
          </h2>
          <p className="mt-4 text-primary-100 text-base max-w-xl mx-auto">
            Create your account today, claim your 3 complimentary Skill Credits, and book your first exchange session.
          </p>
          <div className="mt-8 flex justify-center">
            <Link
              to={isAuthenticated ? "/dashboard" : "/register"}
              className="px-8 py-3.5 bg-white text-primary-700 font-bold rounded-xl shadow-lg hover:bg-neutral-50 hover:shadow-xl transition-all active:scale-95 flex items-center gap-2"
            >
              Join SkillSwap Now
              <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-neutral-100 py-10 mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-gradient-to-br from-primary-500 to-accent-500 rounded-lg flex items-center justify-center">
              <Zap size={12} className="text-white fill-white" />
            </div>
            <span className="font-display font-bold text-sm text-neutral-800">
              Skill<span className="text-primary-600">Swap</span>
            </span>
            <span className="ml-2">© {new Date().getFullYear()} All rights reserved.</span>
          </div>
          <div className="flex items-center gap-6">
            <Link to="/discover" className="hover:text-neutral-800 transition-colors">
              Discover Skills
            </Link>
            <Link to="/credits" className="hover:text-neutral-800 transition-colors">
              Credits Economy
            </Link>
            <Link to="/login" className="hover:text-neutral-800 transition-colors">
              Sign In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
