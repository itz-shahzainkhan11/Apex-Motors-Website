const cars = [
  { name: "BMW M4", type: "Sports", price: 38000000, hp: 503, speed: "290 km/h", wiki: "BMW_M4" },
  { name: "Mercedes-Benz S-Class", type: "Sedan", price: 65000000, hp: 429, speed: "250 km/h", wiki: "Mercedes-Benz_S-Class" },
  { name: "Toyota Land Cruiser", type: "SUV", price: 55000000, hp: 409, speed: "210 km/h", wiki: "Toyota_Land_Cruiser" },
  { name: "Porsche Taycan", type: "Electric", price: 48000000, hp: 402, speed: "230 km/h", wiki: "Porsche_Taycan" },
  { name: "Range Rover", type: "SUV", price: 72000000, hp: 395, speed: "242 km/h", wiki: "Range_Rover" },
  { name: "Honda Civic", type: "Sedan", price: 9500000, hp: 158, speed: "200 km/h", wiki: "Honda_Civic" }
];
const $ = id => document.getElementById(id);
const money = n => "PKR " + Math.round(n).toLocaleString("en-PK");

// Real photos come from each car's Wikipedia page (needs internet)
const cache = {};
const getPhoto = wiki => cache[wiki] ||= fetch("https://en.wikipedia.org/api/rest_v1/page/summary/" + wiki)
  .then(r => r.json());

const photo = c => `<figure class="photo"><img data-wiki="${c.wiki}" alt="${c.name}">
<a href="https://en.wikipedia.org/wiki/${c.wiki}" target="_blank" rel="noopener">Photo: Wikipedia</a></figure>`;

function loadPhotos(box) {
  box.querySelectorAll("img[data-wiki]").forEach(async img => {
    try {
      const data = await getPhoto(img.dataset.wiki);
      img.onload = () => img.classList.add("loaded");
      img.onerror = () => { img.onerror = null; img.src = data.originalimage.source; };
      img.src = data.thumbnail.source.replace(/\/\d+px-/, "/960px-");
    } catch {
      delete cache[img.dataset.wiki];
      img.alt = "Photo could not load: " + img.alt;
    }
  });
}

let type = "All";
function render() {
  const term = $("search").value.trim().toLowerCase();
  const list = cars
    .filter(c => (type === "All" || c.type === type) && c.name.toLowerCase().includes(term))
    .sort((a, b) => $("sort").value === "low" ? a.price - b.price : b.price - a.price);
  $("grid").innerHTML = list.map(c => `<article class="glass card">${photo(c)}<h3>${c.name}</h3><p>${c.type}, ${c.hp} hp</p><strong class="price">${money(c.price)}</strong><button class="btn" data-car="${cars.indexOf(c)}">View details</button></article>`).join("");
  $("empty").hidden = list.length > 0;
  loadPhotos($("grid"));
}

["All", ...new Set(cars.map(c => c.type))].forEach(t => {
  const b = document.createElement("button");
  b.textContent = t;
  if (t === "All") b.className = "active";
  b.onclick = () => {
    type = t;
    document.querySelector("#filters .active").classList.remove("active");
    b.classList.add("active");
    render();
  };
  $("filters").append(b);
});
$("search").oninput = $("sort").onchange = render;

// Details popup
$("grid").onclick = e => {
  const i = e.target.dataset.car;
  if (i === undefined) return;
  const c = cars[i];
  $("modalBody").innerHTML = `${photo(c)}<h2>${c.name}</h2><p>${c.type}. ${c.hp} hp. Top speed ${c.speed}.</p><strong class="price">${money(c.price)}</strong>`;
  loadPhotos($("modalBody"));
  $("modal").showModal();
};
$("close").onclick = () => $("modal").close();

// Finance calculator
$("carSelect").innerHTML = cars.map((c, i) => `<option value="${i}">${c.name}</option>`).join("");
function calculate() {
  const price = cars[$("carSelect").value].price;
  const down = +$("down").value, months = +$("term").value;
  const loan = price * (1 - down / 100);
  $("downOut").textContent = down + "%";
  $("termOut").textContent = months + " months";
  $("monthly").textContent = money(loan * (1 + 0.18 * months / 12) / months);
}
["carSelect", "down", "term"].forEach(id => $(id).oninput = calculate);

// Scroll reveal and counters
const watcher = new IntersectionObserver(entries => entries.forEach(en => {
  if (!en.isIntersecting) return;
  en.target.classList.add("in");
  en.target.querySelectorAll("[data-count]").forEach(el => {
    const end = +el.dataset.count, start = performance.now();
    const step = now => {
      const p = Math.min((now - start) / 1400, 1);
      el.textContent = Math.round(end * p) + "+";
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
  watcher.unobserve(en.target);
}), { threshold: 0.15 });
document.querySelectorAll(".reveal").forEach(el => watcher.observe(el));

addEventListener("scroll", () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  $("progress").style.transform = `scaleX(${scrollY / max})`;
  $("header").classList.toggle("scrolled", scrollY > 40);
}, { passive: true });

// 3D tilt on the hero car
$("stage").innerHTML = photo(cars[0]);
const hero = $("stage").firstElementChild;
loadPhotos($("stage"));
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  $("stage").onpointermove = e => {
    const r = $("stage").getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    hero.style.transform = `rotateY(${x * 12}deg) rotateX(${-y * 12}deg)`;
  };
  $("stage").onpointerleave = () => hero.style.transform = "";
}

// Mobile menu
const setMenu = open => {
  $("nav").classList.toggle("open", open);
  $("menuBtn").setAttribute("aria-expanded", open);
};
$("menuBtn").onclick = () => setMenu(!$("nav").classList.contains("open"));
$("nav").onclick = () => setMenu(false);

// Test drive form
const today = new Date();
today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
$("date").min = today.toISOString().slice(0, 10);
let timer;
$("form").onsubmit = e => {
  e.preventDefault();
  $("toast").textContent = "Thank you! This is a demo, so no request was sent.";
  $("toast").classList.add("show");
  clearTimeout(timer);
  timer = setTimeout(() => $("toast").classList.remove("show"), 3500);
  e.target.reset();
};

render();
calculate();
