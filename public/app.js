async function renderActivities() {
  const res = await fetch("/api/activities");
  const { activities } = await res.json();
  const grid = document.getElementById("activities-grid");
  grid.innerHTML = "";
  for (const item of activities) {
    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      <h3>${item.name}</h3>
      <p>${item.description}</p>
      <p><strong>Schedule:</strong> ${item.schedule}</p>
    `;
    grid.appendChild(card);
  }
}

renderActivities();
