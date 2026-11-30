import { Link } from "react-router-dom";
import { ArrowDown, ArrowRight, ArrowUpRight, BookOpen, Calendar, Search, Users } from "lucide-react";
import useAuthStore from "../../store/useAuthStore";

const steps = [
  { icon: Search, title: "Find your match", text: "Add the skills you teach and the ones you want to learn. Find a peer who fits." },
  { icon: Calendar, title: "Book 30 minutes", text: "Send a request, agree on a time, and spend one credit to book." },
  { icon: BookOpen, title: "Pass it on", text: "Teach a session to earn a credit you can spend on your own learning." },
];

export default function LandingPage() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const destination = isAuthenticated ? "/dashboard" : "/register";

  return (
    <div className="landing-page">
      <section className="landing-hero">
        <div className="landing-hero-copy">
          <p className="landing-kicker"><Users size={18} /> Peer-to-peer learning</p>
          <h1>Teach what you know.<br /><em>Learn what you love.</em></h1>
          <p className="landing-intro">Find someone who can teach you a skill. Book a 30-minute session, or teach one yourself to earn credits.</p>
          <div className="landing-actions">
            <Link to={destination} className="btn-primary">{isAuthenticated ? "Open dashboard" : "Start swapping"} <ArrowUpRight size={19} /></Link>
            <a href="#how-it-works" className="landing-text-link">How it works <ArrowDown size={16} /></a>
          </div>
          {!isAuthenticated && <p className="landing-starter">5 Skill Credits when you sign up</p>}
        </div>

        <figure className="landing-hero-media">
          <img src="/skillswap-workshop.webp" alt="Two students working through a notebook together at a workshop table" width="1280" height="960" fetchPriority="high" />
        </figure>
      </section>

      <section className="landing-how" id="how-it-works">
        <header>
          <h2>How SkillSwap works</h2>
        </header>
        <div className="landing-steps">
          {steps.map(({ icon: Icon, title, text }) => (
            <article key={title}>
              <span className="landing-step-icon"><Icon size={23} aria-hidden="true" /></span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="landing-credits">
        <div>
          <h2>Keep learning on your schedule.</h2>
          <p>Earn credits by teaching. You can also top up your balance when online checkout is available.</p>
        </div>
        <Link to={isAuthenticated ? "/credits" : "/register"} className="btn-outline">
          {isAuthenticated ? "See my credits" : "Create an account"} <ArrowRight size={16} />
        </Link>
      </section>

      <footer className="landing-footer">
        <Link to="/">SkillSwap</Link>
        <Link to={isAuthenticated ? "/dashboard" : "/login"}>{isAuthenticated ? "Dashboard" : "Sign in"}</Link>
      </footer>
    </div>
  );
}
