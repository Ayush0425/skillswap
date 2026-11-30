import { useState } from "react";
import { X, ExternalLink, Copy, Check, Video } from "lucide-react";
import toast from "react-hot-toast";

export default function VideoRoomModal({ isOpen, onClose, session }) {
  const [copied, setCopied] = useState(false);

  if (!isOpen || !session) return null;

  const fallbackLink = `https://meet.jit.si/skillswap-${session._id}`;
  let meetingLink = fallbackLink;
  try {
    const configuredLink = new URL(session.meetingLink);
    if (configuredLink.protocol === "https:") meetingLink = configuredLink.href;
  } catch {
    // Use the default room for missing or invalid legacy links.
  }
  const isJitsi = new URL(meetingLink).hostname === "meet.jit.si";

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(meetingLink);
      setCopied(true);
      toast.success("Meeting link copied");
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error("Could not copy the meeting link. Use Open in Tab.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl w-full max-w-5xl h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 bg-neutral-900/90 border-b border-neutral-800 flex flex-wrap gap-3 items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-600/20 text-primary-400 flex items-center justify-center">
              <Video size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-white font-bold text-base">
                  Live Skill Session: {session.skill?.name || "Exchange"}
                </h3>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  {isJitsi ? "Jitsi Meet" : "External meeting"}
                </span>
              </div>
              <p className="text-neutral-400 text-xs mt-0.5">
                Teacher: <strong className="text-neutral-200">{session.teacher?.name}</strong> · Learner: <strong className="text-neutral-200">{session.learner?.name}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={copyLink}
              className="btn border border-neutral-700 bg-neutral-800 text-white hover:bg-neutral-700 hover:text-white whitespace-nowrap text-xs py-1.5 px-3"
              title="Copy room link"
            >
              {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
              {copied ? "Copied" : "Copy Link"}
            </button>

            <a
              href={meetingLink}
              target="_blank"
              rel="noreferrer"
              className="btn border border-neutral-700 bg-neutral-800 text-white hover:bg-neutral-700 hover:text-white whitespace-nowrap text-xs py-1.5 px-3"
              title="Open full page in new tab"
            >
              <ExternalLink size={14} />
              Open in Tab
            </a>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors ml-2"
              title="Close Room"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Video Frame */}
        <div className="flex-1 bg-black relative">
          {isJitsi ? (
            <iframe
              src={meetingLink}
              title="SkillSwap Video Session"
              className="w-full h-full border-0"
              allow="camera; microphone; fullscreen; display-capture; autoplay; clipboard-write"
            />
          ) : (
            <div className="grid h-full place-items-center p-6 text-center text-neutral-200">
              Use Open in Tab to join this meeting with its provider.
            </div>
          )}
        </div>

        {/* Footer controls / note */}
        <div className="px-6 py-2.5 bg-neutral-950 border-t border-neutral-800/80 flex items-center justify-between text-xs text-neutral-400">
          <span>
            {isJitsi && "The host must sign in to Jitsi to start the room. Use Open in Tab if needed."}
          </span>
          <button
            onClick={onClose}
            className="text-primary-400 hover:text-primary-300 font-medium"
          >
            Leave Video Room
          </button>
        </div>
      </div>
    </div>
  );
}
