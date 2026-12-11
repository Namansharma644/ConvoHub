import { useAuth } from "../context/AuthContext.jsx";
import LogoutButton from "../components/LogOutButton.jsx";
import './Dashboard.css';
import { useState, useEffect } from "react";
import api from "../api/axios.js";
import { useNavigate } from "react-router";


function DashboardPage() {
  const { user } = useAuth();
  const [meetingCode, setMeetingCode] = useState("");
  const [createdMeeting, setCreatedMeeting] = useState(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState("");
  const navigate = useNavigate();
  const [meetings, setMeetings] = useState([]);
  const [meetingsLoading, setMeetingsLoading] = useState(true);
  const [meetingsError, setMeetingsError] = useState("");

  useEffect(() => {
    const fetchMyMeeting = async () => {
      setMeetingsError("");
      try {
        setMeetingsLoading(true);
        const response = await api.get("/meeting/getMyMeeting");
        setMeetings(response.data.meetings);
      }
      catch (error) {
        if (error?.response?.status === 404) {
          setMeetings([]);
          return;
        }
        setMeetingsError(
          error.response?.data?.message ||
          "Unable to fetch meeting. Please try again."
        );
      }
      finally {
        setMeetingsLoading(false);
      }
    }

    fetchMyMeeting();
  }, [])

  const handleCopyMeetingCodeCopy = async () => {
    setCopyError("");
    setCopied(false);

    try {
      await navigator.clipboard.writeText(
        createdMeeting.meetingCode
      );
      setCopied(true);
    }
    catch (error) {
      setCopyError("unable to copy text.Please try again...");
    }
  }

  const handleJoinMeeting = async () => {
    const code = meetingCode.trim();

    setJoinError("");

    if (!code) {
      setJoinError("Meeting code is required");
      return;
    }

    try {
      setJoining(true);

      await api.post("/meetingParticipant/join", {
        meetingCode: code
      });

      navigate(`/meeting/${encodeURIComponent(code)}`);

    } catch (err) {
      setJoinError(
        err.response?.data?.message ||
        "Unable to join. Please try again."
      );
    } finally {
      setJoining(false);
    }
  };

  const handleCreateMeeting = async () => {
    setError("");
    try {
      setCreating(true);
      const response = await api.post("/meeting/create");
      setCreatedMeeting(response.data.meeting);
      setMeetings((prev) => [
        response.data.meeting,
        ...prev
      ]);
    }
    catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to create meeting. Please try again."
      );
    }
    finally {
      setCreating(false);
    }
  }


  return (
    <>
      <nav className="dashboard-nav">
        <h1>ConvoHub</h1>

        <div className="nav-user">
          <span>{user?.username}</span>
          <LogoutButton />
        </div>
      </nav>

      <section className="welcome-section">
        <h2>Welcome back,{user?.username}</h2>
        <p>
          Ready to connect? Create a new meeting
          or join an existing one.
        </p>
      </section>

      <section className="action-section">
        <div className="action-card">
          <h2>Create Meeting</h2>
          <p>Let's Connect the world</p>
          <button
            type="button"
            onClick={handleCreateMeeting}
            disabled={creating}
          >
            {creating ? "Creating..." : "Create Meeting"}
          </button>
          {error && <p role="alert">{error}</p>}
        </div>
        <div className="action-card">
          <h2>Join Meeting</h2>
          <input
            type="text"
            value={meetingCode}
            onChange={(e) => {
              setMeetingCode(e.target.value)
            }}
            placeholder="Enter MeetingCode"
            required
          />
          <button
            type="button"
            onClick={handleJoinMeeting}
            disabled={joining}
          >
            {joining ? "Joining..." : "Join Meeting"}
          </button>
          {joinError && <p role="alert">{joinError}</p>}
        </div>
      </section>

      {createdMeeting && (
        <section className="created-meeting" aria-live="polite">

          <div className="created-meeting-header">
            <h2>Meeting created successfully!</h2>

            <p>
              Your meeting is ready. Share this code
              with others to invite them.
            </p>
          </div>

          <div className="meeting-code-box">
            <span>Your Meeting Code</span>

            <strong>
              {createdMeeting.meetingCode}
            </strong>
            <button
              type="button"
              onClick={handleCopyMeetingCodeCopy}
              className="copy-code-btn"
            >
              {copied ? "Copied!" : "Copy Code"}
            </button>
            {copyError && <p role="alert">{copyError}</p>}
          </div>

        </section>
      )}

      <section className="meetings-section">

        <div className="meetings-header">
          <h2>My Meetings</h2>
          <p>View your previously created meetings.</p>
        </div>

        <div className="meetings-list">
          {meetingsLoading ? (
            <p>Loading meetings...</p>

          ) : meetingsError ? (
            <p role="alert">{meetingsError}</p>

          ) : meetings.length === 0 ? (
            <p>No meetings created yet.</p>

          ) : (meetings.map((meeting) => (
            <div key={meeting._id} className="meeting-item">
              <h3>{meeting.meetingCode}</h3>
              <p>{meeting.date ? new Date(meeting.date).toLocaleDateString()
                : "Date unavailable"}</p>
              <button
                type="button"
                onClick={() =>
                  navigate(`/meeting/${encodeURIComponent(meeting.meetingCode)}`)
                }
              >
                View Meeting
              </button>
            </div>
          )))}
        </div>

      </section>
    </>
  )
}

export default DashboardPage;