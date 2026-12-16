function ParticipantsPanel({ participants }) {
    return (
        <aside className="participants-panel">
            <h2>Participants ({participants.length})</h2>

            {participants.length == 0 ? (
                <p>No participants yet.</p>
            ) : (
                participants.map((participant) => (
                    <div key={participant.userId}>
                        <p>{participant.name}</p>
                        <p>@{participant.username}</p>
                    </div>
                )))}
        </aside>
    );
}

export default ParticipantsPanel;