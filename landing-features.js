(() => {
  const root = document.querySelector(".capabilities");
  if (!root) return;
  const segments = [...root.querySelectorAll(".demo-segment")];
  if (segments.length) {
    let active = 0;
    window.setInterval(() => {
      segments.forEach((item, index) => item.classList.toggle("active", index === active));
      active = (active + 1) % segments.length;
    }, 1900);
  }
  const cards = [...root.querySelectorAll(".cap-card")];
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("cap-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    cards.forEach(card => observer.observe(card));
  } else {
    cards.forEach(card => card.classList.add("cap-visible"));
  }
})();