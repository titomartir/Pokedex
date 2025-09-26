// script.js - POKEDEX COMPLETA Y FUNCIONAL

// ===== CONFIGURACIÓN GLOBAL =====
const POKEAPI_BASE_URL = 'https://pokeapi.co/api/v2';
const POKEMONS_PER_PAGE = 20;
const FAVORITES_KEY = 'pokedex-favorites';

// ===== ESTADO GLOBAL =====
let currentPage = 0;
let allPokemons = [];
let favorites = [];

// ===== ELEMENTOS DEL DOM =====
const pokemonListElement = document.getElementById('pokemonList');
const loadMoreButton = document.querySelector('.pokedex__load-more');
const pokemonDetailElement = document.getElementById('pokemonDetail');
const searchInput = document.querySelector('.pokedex__search-input');
const favoritesListElement = document.getElementById('favoritesList');

// ===== DEBUG Y UTILIDADES =====
function debugFavorites() {
    console.log('=== 🐛 DEBUG FAVORITOS ===');
    console.log('Favoritos en memoria:', favorites);
    console.log('Favoritos en localStorage:', localStorage.getItem(FAVORITES_KEY));
    console.log('Botones de favoritos:', document.querySelectorAll('.pokemon-card__favorite-btn').length);
    console.log('toggleFavorite existe:', typeof toggleFavorite === 'function');
}

// ===== INICIALIZACIÓN =====
document.addEventListener('DOMContentLoaded', initApp);

async function initApp() {
    try {
        console.log('🚀 Inicializando Pokedex...');
        loadFavoritesFromStorage();
        await loadPokemons();
        setupEventListeners();
        renderFavoritesList();
        console.log('✅ Pokedex inicializada correctamente');
    } catch (error) {
        console.error('❌ Error al inicializar:', error);
        showError('Error al cargar los Pokémon. Intenta recargar la página.');
    }
}

function setupEventListeners() {
    // Event delegation para clics en Pokémon
    pokemonListElement.addEventListener('click', handlePokemonClick);
    
    // Botón cargar más
    if (loadMoreButton) {
        loadMoreButton.addEventListener('click', loadMorePokemons);
    }
    
    // Búsqueda en tiempo real
    if (searchInput) {
        searchInput.addEventListener('input', handleSearch);
    }
    
    console.log('✅ Event listeners configurados');
}

// ===== GESTIÓN DE FAVORITOS =====
function loadFavoritesFromStorage() {
    try {
        const storedFavorites = localStorage.getItem(FAVORITES_KEY);
        favorites = storedFavorites ? JSON.parse(storedFavorites) : [];
        console.log('⭐ Favoritos cargados:', favorites.length);
    } catch (error) {
        console.error('Error al cargar favoritos:', error);
        favorites = [];
    }
}

function saveFavoritesToStorage() {
    try {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    } catch (error) {
        console.error('Error al guardar favoritos:', error);
    }
}

function checkIfFavorite(pokemonId) {
    return favorites.includes(parseInt(pokemonId));
}

function addToFavorites(pokemonId) {
    const id = parseInt(pokemonId);
    if (!favorites.includes(id)) {
        favorites.push(id);
        saveFavoritesToStorage();
        console.log('⭐ Pokémon agregado a favoritos:', id);
        return true;
    }
    return false;
}

function removeFromFavorites(pokemonId) {
    const id = parseInt(pokemonId);
    const index = favorites.indexOf(id);
    if (index > -1) {
        favorites.splice(index, 1);
        saveFavoritesToStorage();
        console.log('❌ Pokémon removido de favoritos:', id);
        return true;
    }
    return false;
}

function toggleFavorite(pokemonId, event) {
    if (event) {
        event.stopPropagation();
        event.preventDefault();
    }
    
    console.log('🔹 toggleFavorite ejecutado para:', pokemonId);
    const id = parseInt(pokemonId);
    let wasAdded = false;
    
    if (checkIfFavorite(id)) {
        removeFromFavorites(id);
        wasAdded = false;
    } else {
        addToFavorites(id);
        wasAdded = true;
    }
    
    // Actualizar UI inmediatamente
    updateFavoriteButtons(id);
    renderFavoritesList();
    showFavoriteNotification(id, wasAdded);
    
    return wasAdded;
}

function updateFavoriteButtons(pokemonId) {
    const id = parseInt(pokemonId);
    const isFavorite = checkIfFavorite(id);
    
    // Actualizar botones en tarjetas
    const cardButtons = document.querySelectorAll(`.pokemon-card__favorite-btn[data-pokemon-id="${id}"]`);
    cardButtons.forEach(button => {
        button.textContent = isFavorite ? '★' : '☆';
        button.classList.toggle('pokemon-card__favorite-btn--active', isFavorite);
        button.title = isFavorite ? 'Quitar de favoritos' : 'Agregar a favoritos';
    });
    
    // Actualizar botón en detalle
    const detailButton = document.querySelector('.pokemon-detail__favorite-btn');
    if (detailButton) {
        detailButton.textContent = isFavorite ? '★ Quitar de favoritos' : '☆ Agregar a favoritos';
        detailButton.classList.toggle('pokemon-detail__favorite-btn--active', isFavorite);
    }
}

// ===== API POKEAPI =====
async function loadPokemons() {
    try {
        showLoading('Cargando Pokémon...');
        
        const offset = currentPage * POKEMONS_PER_PAGE;
        const url = `${POKEAPI_BASE_URL}/pokemon?limit=${POKEMONS_PER_PAGE}&offset=${offset}`;
        
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        
        const data = await response.json();
        allPokemons = [...allPokemons, ...data.results];
        
        await renderPokemonList(data.results);
        currentPage++;
        
        hideLoading();
        console.log(`📊 Pokémon cargados: ${allPokemons.length}`);
        
    } catch (error) {
        console.error('❌ Error al cargar Pokémon:', error);
        hideLoading();
        showError('Error al cargar la lista de Pokémon');
    }
}

async function getPokemonDetails(url) {
    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        
        const pokemonData = await response.json();
        
        return {
            id: pokemonData.id,
            name: pokemonData.name,
            image: pokemonData.sprites.other['official-artwork']?.front_default || pokemonData.sprites.front_default,
            types: pokemonData.types.map(typeInfo => typeInfo.type.name),
            abilities: pokemonData.abilities.map(abilityInfo => abilityInfo.ability.name),
            stats: pokemonData.stats.map(statInfo => ({
                name: statInfo.stat.name,
                value: statInfo.base_stat
            })),
            height: pokemonData.height / 10,
            weight: pokemonData.weight / 10
        };
        
    } catch (error) {
        console.error('Error al obtener detalles:', error);
        throw error;
    }
}

// ===== RENDERIZADO =====
async function renderPokemonList(pokemons) {
    try {
        showSkeletonLoading(pokemons.length);
        
        const pokemonCards = await Promise.all(
            pokemons.map(async (pokemon) => {
                try {
                    const details = await getPokemonDetails(pokemon.url);
                    return createPokemonCard(details);
                } catch (error) {
                    console.error(`Error al cargar ${pokemon.name}:`, error);
                    return createErrorCard(pokemon.name);
                }
            })
        );
        
        pokemonListElement.innerHTML = '';
        pokemonCards.forEach(card => {
            if (card) pokemonListElement.appendChild(card);
        });
        
    } catch (error) {
        console.error('❌ Error al renderizar lista:', error);
        showError('Error al mostrar los Pokémon');
    }
}

function createPokemonCard(pokemon) {
    const card = document.createElement('div');
    card.className = 'pokemon-card';
    card.dataset.pokemonId = pokemon.id;
    card.dataset.pokemonName = pokemon.name;
    
    const isFavorite = checkIfFavorite(pokemon.id);
    const favoriteIcon = isFavorite ? '★' : '☆';
    const favoriteClass = isFavorite ? 'pokemon-card__favorite-btn--active' : '';
    
    card.innerHTML = `
        <div class="pokemon-card__header">
            <div class="pokemon-card__number">#${pokemon.id.toString().padStart(3, '0')}</div>
            <button class="pokemon-card__favorite-btn ${favoriteClass}" 
                    data-pokemon-id="${pokemon.id}"
                    title="${isFavorite ? 'Quitar de favoritos' : 'Agregar a favoritos'}">
                ${favoriteIcon}
            </button>
        </div>
        <img class="pokemon-card__image" src="${pokemon.image}" alt="${pokemon.name}" 
             onerror="this.src='https://via.placeholder.com/100x100/cccccc/666666?text=?'">
        <div class="pokemon-card__name">${capitalizeFirstLetter(pokemon.name)}</div>
        <div class="pokemon-card__types">
            ${pokemon.types.map(type => `<span class="type type--${type}">${type}</span>`).join('')}
        </div>
        <div class="pokemon-card__stats">
            <div class="stat-mini">
                <span class="stat-mini__label">HP</span>
                <span class="stat-mini__value">${pokemon.stats.find(s => s.name === 'hp')?.value || 0}</span>
            </div>
            <div class="stat-mini">
                <span class="stat-mini__label">ATK</span>
                <span class="stat-mini__value">${pokemon.stats.find(s => s.name === 'attack')?.value || 0}</span>
            </div>
        </div>
    `;
    
    // EVENT LISTENER PARA FAVORITOS
    const favoriteBtn = card.querySelector('.pokemon-card__favorite-btn');
    favoriteBtn.addEventListener('click', function(e) {
        console.log('🎯 Clic en botón favorito:', pokemon.id);
        e.stopPropagation();
        e.preventDefault();
        toggleFavorite(pokemon.id, e);
    });
    
    return card;
}

async function showPokemonDetail(pokemonId) {
    try {
        showDetailLoading();
        
        const pokemon = allPokemons.find(p => p.url.includes(`/pokemon/${pokemonId}/`));
        if (!pokemon) throw new Error('Pokémon no encontrado');
        
        const details = await getPokemonDetails(pokemon.url);
        pokemonDetailElement.innerHTML = createPokemonDetailHTML(details);
        
        // Configurar botón de favoritos en el detalle
        const detailFavoriteBtn = pokemonDetailElement.querySelector('.pokemon-detail__favorite-btn');
        if (detailFavoriteBtn) {
            detailFavoriteBtn.addEventListener('click', function(e) {
                e.preventDefault();
                toggleFavorite(pokemonId, e);
            });
        }
        
    } catch (error) {
        console.error('❌ Error al mostrar detalles:', error);
        showDetailError('Error al cargar los detalles del Pokémon');
    }
}

function createPokemonDetailHTML(pokemon) {
    const isFavorite = checkIfFavorite(pokemon.id);
    
    return `
        <div class="pokemon-detail">
            <div class="pokemon-detail__header">
                <img class="pokemon-detail__image" src="${pokemon.image}" alt="${pokemon.name}">
                <div class="pokemon-detail__info">
                    <h3 class="pokemon-detail__name">${capitalizeFirstLetter(pokemon.name)}</h3>
                    <div class="pokemon-detail__number">#${pokemon.id.toString().padStart(3, '0')}</div>
                    <button class="pokemon-detail__favorite-btn ${isFavorite ? 'pokemon-detail__favorite-btn--active' : ''}">
                        ${isFavorite ? '★ Quitar de favoritos' : '☆ Agregar a favoritos'}
                    </button>
                </div>
            </div>
            
            <div class="pokemon-detail__types">
                <h4>Tipo(s):</h4>
                ${pokemon.types.map(type => `<span class="type type--${type}">${type}</span>`).join('')}
            </div>
            
            <div class="pokemon-detail__stats">
                <h4>Estadísticas Base:</h4>
                ${pokemon.stats.map(stat => `
                    <div class="stat-bar">
                        <span class="stat-bar__label">${getStatName(stat.name)}:</span>
                        <div class="stat-bar__container">
                            <div class="stat-bar__fill" style="width: ${(stat.value / 255) * 100}%"></div>
                            <span class="stat-bar__value">${stat.value}</span>
                        </div>
                    </div>
                `).join('')}
            </div>
            
            <div class="pokemon-detail__abilities">
                <h4>Habilidades:</h4>
                ${pokemon.abilities.map(ability => `<span class="ability">${capitalizeFirstLetter(ability)}</span>`).join('')}
            </div>
            
            <div class="pokemon-detail__physical">
                <div class="physical-info">
                    <div class="physical-info__item">
                        <strong>Altura:</strong> ${pokemon.height} m
                    </div>
                    <div class="physical-info__item">
                        <strong>Peso:</strong> ${pokemon.weight} kg
                    </div>
                </div>
            </div>
        </div>
    `;
}

// ===== FAVORITOS - RENDERIZADO =====
async function renderFavoritesList() {
    try {
        if (favorites.length === 0) {
            favoritesListElement.innerHTML = `
                <div class="favorites-empty">
                    <p>No hay Pokémon favoritos</p>
                    <small>Haz clic en ☆ para agregar favoritos</small>
                </div>
            `;
            return;
        }
        
        favoritesListElement.innerHTML = '<p>Cargando favoritos...</p>';
        
        const favoritePokemons = await Promise.all(
            favorites.map(async (pokemonId) => {
                try {
                    const pokemon = allPokemons.find(p => p.url.includes(`/pokemon/${pokemonId}/`));
                    return pokemon ? await getPokemonDetails(pokemon.url) : null;
                } catch (error) {
                    console.error(`Error al cargar favorito ${pokemonId}:`, error);
                    return null;
                }
            })
        );
        
        const validPokemons = favoritePokemons.filter(p => p !== null);
        
        if (validPokemons.length === 0) {
            favoritesListElement.innerHTML = '<p>Error al cargar favoritos</p>';
            return;
        }
        
        favoritesListElement.innerHTML = '';
        validPokemons.forEach(pokemon => {
            const favoriteCard = createFavoriteCard(pokemon);
            favoritesListElement.appendChild(favoriteCard);
        });
        
    } catch (error) {
        console.error('❌ Error al renderizar favoritos:', error);
        favoritesListElement.innerHTML = '<p class="error">Error al cargar favoritos</p>';
    }
}

function createFavoriteCard(pokemon) {
    const card = document.createElement('div');
    card.className = 'favorite-card';
    card.dataset.pokemonId = pokemon.id;
    
    card.innerHTML = `
        <div class="favorite-card__content">
            <img class="favorite-card__image" src="${pokemon.image}" alt="${pokemon.name}">
            <div class="favorite-card__info">
                <div class="favorite-card__name">${capitalizeFirstLetter(pokemon.name)}</div>
                <div class="favorite-card__number">#${pokemon.id.toString().padStart(3, '0')}</div>
                <div class="favorite-card__types">
                    ${pokemon.types.map(type => `<span class="type type--${type}">${type}</span>`).join('')}
                </div>
            </div>
            <button class="favorite-card__remove-btn" title="Quitar de favoritos">×</button>
        </div>
    `;
    
    card.addEventListener('click', (e) => {
        if (!e.target.closest('.favorite-card__remove-btn')) {
            showPokemonDetail(pokemon.id);
        }
    });
    
    const removeBtn = card.querySelector('.favorite-card__remove-btn');
    removeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        removeFromFavorites(pokemon.id);
        renderFavoritesList();
        updateFavoriteButtons(pokemon.id);
    });
    
    return card;
}

// ===== BÚSQUEDA Y PAGINACIÓN =====
function handleSearch(event) {
    const searchTerm = event.target.value.toLowerCase().trim();
    
    if (searchTerm === '') {
        renderAllPokemons();
        return;
    }
    
    const filteredPokemons = allPokemons.filter(pokemon => 
        pokemon.name.toLowerCase().includes(searchTerm) ||
        pokemon.url.includes(`/pokemon/${searchTerm}/`)
    );
    
    renderFilteredPokemons(filteredPokemons);
}

function handlePokemonClick(event) {
    if (event.target.closest('.pokemon-card__favorite-btn')) {
        return;
    }
    
    const card = event.target.closest('.pokemon-card');
    if (card) {
        const pokemonId = card.dataset.pokemonId;
        showPokemonDetail(pokemonId);
    }
}

function loadMorePokemons() {
    loadPokemons();
}

async function renderAllPokemons() {
    pokemonListElement.innerHTML = '';
    await renderPokemonList(allPokemons);
}

async function renderFilteredPokemons(filteredPokemons) {
    pokemonListElement.innerHTML = '';
    
    if (filteredPokemons.length === 0) {
        pokemonListElement.innerHTML = '<p class="no-results">No se encontraron Pokémon</p>';
        return;
    }
    
    await renderPokemonList(filteredPokemons);
}

// ===== UI/UX Y NOTIFICACIONES =====
function showFavoriteNotification(pokemonId, wasAdded) {
    const pokemon = allPokemons.find(p => p.url.includes(`/pokemon/${pokemonId}/`));
    const pokemonName = pokemon ? capitalizeFirstLetter(pokemon.name) : `Pokémon ${pokemonId}`;
    
    const notification = document.createElement('div');
    notification.className = `favorite-notification ${wasAdded ? 'favorite-notification--added' : 'favorite-notification--removed'}`;
    notification.innerHTML = `
        <span class="favorite-notification__icon">${wasAdded ? '★' : '☆'}</span>
        <span class="favorite-notification__text">
            ${wasAdded ? 'Agregado a' : 'Removido de'} favoritos: ${pokemonName}
        </span>
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => notification.classList.add('favorite-notification--show'), 100);
    setTimeout(() => {
        notification.classList.remove('favorite-notification--show');
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

function showSkeletonLoading(count) {
    pokemonListElement.innerHTML = '';
    for (let i = 0; i < count; i++) {
        const skeleton = document.createElement('div');
        skeleton.className = 'pokemon-card skeleton';
        skeleton.innerHTML = `
            <div class="skeleton__image"></div>
            <div class="skeleton__text skeleton__text--short"></div>
            <div class="skeleton__text skeleton__text--long"></div>
        `;
        pokemonListElement.appendChild(skeleton);
    }
}

function createErrorCard(pokemonName) {
    const card = document.createElement('div');
    card.className = 'pokemon-card error-card';
    card.innerHTML = `
        <div class="error-card__icon">⚠️</div>
        <div class="error-card__name">${capitalizeFirstLetter(pokemonName)}</div>
        <div class="error-card__message">Error al cargar</div>
    `;
    return card;
}

function showLoading(message) {
    pokemonDetailElement.innerHTML = `<div class="loading">${message}</div>`;
}

function hideLoading() {
    // Implementar según necesidad
}

function showError(message) {
    pokemonDetailElement.innerHTML = `<div class="error">${message}</div>`;
}

function showDetailLoading() {
    pokemonDetailElement.innerHTML = `
        <div class="detail-loading">
            <div class="detail-loading__spinner"></div>
            <p>Cargando detalles...</p>
        </div>
    `;
}

function showDetailError(message) {
    pokemonDetailElement.innerHTML = `
        <div class="detail-error">
            <div class="detail-error__icon">❌</div>
            <p>${message}</p>
            <button class="detail-error__retry" onclick="initApp()">Reintentar</button>
        </div>
    `;
}

// ===== UTILIDADES =====
function capitalizeFirstLetter(string) {
    return string.charAt(0).toUpperCase() + string.slice(1);
}

function getStatName(statName) {
    const statNames = {
        'hp': 'HP',
        'attack': 'Ataque',
        'defense': 'Defensa',
        'special-attack': 'At. Especial',
        'special-defense': 'Def. Especial',
        'speed': 'Velocidad'
    };
    return statNames[statName] || statName;
}

// ===== INICIALIZACIÓN MANUAL PARA PRUEBAS =====
console.log('🎮 Para probar favoritos manualmente:');
console.log('   toggleFavorite(1) - Agrega/remueve Bulbasaur');
console.log('   debugFavorites() - Ver estado actual');