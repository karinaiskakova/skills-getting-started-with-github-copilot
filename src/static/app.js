document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");

  function showMessage(message, type) {
    messageDiv.textContent = message;
    messageDiv.className = type;
    messageDiv.classList.remove("hidden");

    setTimeout(() => {
      messageDiv.classList.add("hidden");
    }, 5000);
  }

  function setAvailability(availability, spotsLeft) {
    const label = document.createElement("strong");
    label.textContent = "Availability:";
    availability.replaceChildren(label, ` ${spotsLeft} spots left`);
  }

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft = details.max_participants - details.participants.length;

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
        `;

        const availability = document.createElement("p");
        availability.className = "activity-availability";
        setAvailability(availability, spotsLeft);
        activityCard.appendChild(availability);

        const participantsSection = document.createElement("div");
        participantsSection.className = "participants-section";

        const participantsHeading = document.createElement("h5");
        participantsHeading.textContent = "Participants";
        participantsSection.appendChild(participantsHeading);

        const participantsList = document.createElement("ul");
        participantsList.className = "participant-list";
        function addEmptyParticipantsMessage() {
          const emptyMessage = document.createElement("li");
          emptyMessage.className = "participant-empty";
          emptyMessage.textContent = "No participants yet";
          participantsList.appendChild(emptyMessage);
        }

        async function removeParticipant(email, participant) {
          const removeButton = participant.querySelector(".participant-remove");
          removeButton.disabled = true;

          try {
            const response = await fetch(
              `/activities/${encodeURIComponent(name)}/signup?email=${encodeURIComponent(email)}`,
              { method: "DELETE" }
            );
            const result = await response.json();

            if (!response.ok) {
              showMessage(result.detail || "Unable to unregister participant", "error");
              removeButton.disabled = false;
              return;
            }

            participant.remove();
            const participantIndex = details.participants.indexOf(email);
            if (participantIndex !== -1) {
              details.participants.splice(participantIndex, 1);
            }
            setAvailability(
              availability,
              details.max_participants - details.participants.length
            );

            if (participantsList.children.length === 0) {
              addEmptyParticipantsMessage();
            }

            showMessage(result.message, "success");
          } catch (error) {
            showMessage("Failed to unregister participant. Please try again.", "error");
            removeButton.disabled = false;
            console.error("Error unregistering participant:", error);
          }
        }

        details.participants.forEach((email) => {
          const participant = document.createElement("li");
          participant.className = "participant-item";

          const participantEmail = document.createElement("span");
          participantEmail.textContent = email;
          participant.appendChild(participantEmail);

          const removeButton = document.createElement("button");
          removeButton.type = "button";
          removeButton.className = "participant-remove";
          removeButton.setAttribute("aria-label", `Unregister ${email} from ${name}`);
          removeButton.title = `Unregister ${email}`;
          removeButton.innerHTML = `
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M4 7h16M10 11v6m4-6v6M5 7l1 14h12l1-14M9 7V4h6v3" />
            </svg>
          `;
          removeButton.addEventListener("click", () => removeParticipant(email, participant));
          participant.appendChild(removeButton);
          participantsList.appendChild(participant);
        });

        if (details.participants.length === 0) {
          addEmptyParticipantsMessage();
        }

        participantsSection.appendChild(participantsList);
        activityCard.appendChild(participantsSection);
        activitiesList.appendChild(activityCard);

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        showMessage(result.message, "success");
        signupForm.reset();
      } else {
        showMessage(result.detail || "An error occurred", "error");
      }
    } catch (error) {
      showMessage("Failed to sign up. Please try again.", "error");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
