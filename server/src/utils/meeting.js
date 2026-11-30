import crypto from "crypto";

/**
 * Generate a unique Jitsi Meet room link.
 * The host signs in to Jitsi. SkillSwap does not need a Jitsi API key.
 *
 * @param {string|object} sessionId - Mongo ID of the session
 * @returns {{ meetingLink: string, roomName: string }}
 */
export const generateMeetingLink = (sessionId) => {
  const cleanId = sessionId?.toString() || "live";
  const randomHash = crypto.randomBytes(6).toString("hex");
  const roomName = `skillswap-session-${cleanId.slice(-6)}-${randomHash}`;

  // Config parameters:
  // - prejoinPageEnabled=false (straight into the room)
  // - startWithAudioMuted=false
  // - startWithVideoMuted=false
  const meetingLink = `https://meet.jit.si/${roomName}#config.prejoinPageEnabled=false&config.startWithAudioMuted=false&config.startWithVideoMuted=false`;

  return { meetingLink, roomName };
};
