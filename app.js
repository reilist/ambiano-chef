let allRecipes = [];

const inputIng = document.getElementById('ingrediente');
const inputGrammi = document.getElementById('grammi');
const listContainer = document.getElementById('recipes-list');
const countLabel = document.getElementById('results-count');
const viewSearch = document.getElementById('view-search');
const viewDetail = document.getElementById('view-detail');
const detailContent = document.getElementById('recipe-detail-content');

async function loadRecipes() {
  try {
    const res = await fetch('ricette.json');
    allRecipes = await res.json();
    renderList();
  } catch (e) {
    listContainer.innerHTML = '<p>Errore nel caricamento di ricette.json</p>';
  }
}

function calculateRecipe(recipe, userGrams) {
  const targetGrams = userGrams > 0 ? userGrams : recipe.peso_base_g;
  const ratio = targetGrams / recipe.peso_base_g;
  // Formula non lineare per evitare di bruciare o lasciare crudo il cibo
  const newTime = Math.max(2, Math.round(recipe.tempo_base_min * (1 + (ratio - 1) * recipe.coeff_tempo)));
  const overCapacity = targetGrams > recipe.peso_max_g;

  const scaledIngredients = recipe.ingredienti_secondari.map(ing => {
    const rawVal = ing.qta * ratio;
    const formattedVal = rawVal < 10 ? Math.round(rawVal * 10) / 10 : Math.round(rawVal);
    return { nome: ing.nome, qta: formattedVal, unita: ing.unita };
  });

  return { targetGrams, newTime, overCapacity, scaledIngredients };
}

function renderList() {
  const query = inputIng.value.trim().toLowerCase();
  const userGrams = parseFloat(inputGrammi.value) || 0;

  const filtered = allRecipes.filter(r =>
    r.ingrediente_chiave.toLowerCase().includes(query) ||
    r.nome.toLowerCase().includes(query)
  );

  countLabel.textContent = query
    ? `${filtered.length} ricette trovate per "${inputIng.value}"`
    : `Tutte le ricette (${filtered.length})`;

  listContainer.innerHTML = filtered.map(r => {
    const calc = calculateRecipe(r, userGrams);
    return `
      <div class="recipe-card" onclick="openDetail('${r.id}')">
        <div class="recipe-title">${r.nome}</div>
        <div class="badges">
          <span class="badge">⚖️ ${calc.targetGrams} g</span>
          <span class="badge">🌡️ ${r.temp_c} °C</span>
          <span class="badge">⏱️ ${calc.newTime} min</span>
          <span class="badge badge-prog">🎛️ ${r.programma}</span>
        </div>
      </div>
    `;
  }).join('');
}

function openDetail(id) {
  const r = allRecipes.find(item => item.id === id);
  const userGrams = parseFloat(inputGrammi.value) || 0;
  const calc = calculateRecipe(r, userGrams);

  detailContent.innerHTML = `
    <div class="detail-box">
      <h2>${r.nome}</h2>
      <div class="specs-grid">
        <div class="spec-item"><span>PROGRAMMA</span><strong>${r.programma}</strong></div>
        <div class="spec-item"><span>TEMPERATURA</span><strong>${r.temp_c} °C</strong></div>
        <div class="spec-item"><span>TEMPO</span><strong>${calc.newTime} min</strong></div>
      </div>

      ${calc.overCapacity ? `<div class="alert-batch">⚠️ Supera i ${r.peso_max_g} g consigliati per il cestello da 6,5L: dividi in 2 cotture!</div>` : ''}

      <h3>Ingredienti calcolati</h3>
      <ul class="ing-list">
        <li><strong>${r.ingrediente_chiave.toUpperCase()}</strong><strong>${calc.targetGrams} g</strong></li>
        ${calc.scaledIngredients.map(i => `<li><span>${i.nome}</span><strong>${i.qta} ${i.unita}</strong></li>`).join('')}
      </ul>

      <h3>Procedura passo-passo</h3>
      <div>
        ${r.procedura.map((step, idx) => `
          <div class="step-item">
            <div class="step-num">${idx + 1}</div>
            <div class="step-text">${step}</div>
          </div>
        `).join('')}
      </div>
    </div>
  `;

  viewSearch.classList.add('hidden');
  viewDetail.classList.remove('hidden');
  window.scrollTo(0, 0);
}

document.getElementById('btn-back').addEventListener('click', () => {
  viewDetail.classList.add('hidden');
  viewSearch.classList.remove('hidden');
});

inputIng.addEventListener('input', renderList);
inputGrammi.addEventListener('input', renderList);

loadRecipes();
