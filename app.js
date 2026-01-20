// D&D Encounter Generator - Main Application Logic

// Application state
let regions = [];
let encounters = [];
let monsters = [];
let currentEncounter = null;

// Storage keys
const STORAGE_KEYS = {
    REGIONS: 'dnd_encounter_regions',
    ENCOUNTERS: 'dnd_encounter_encounters',
    MONSTERS: 'dnd_encounter_monsters',
    INITIALIZED: 'dnd_encounter_initialized'
};

// ============================================================================
// LOCALSTORAGE FUNCTIONS
// ============================================================================

/**
 * Check if localStorage is available
 */
function isLocalStorageAvailable() {
    try {
        const test = '__storage_test__';
        localStorage.setItem(test, test);
        localStorage.removeItem(test);
        return true;
    } catch (e) {
        return false;
    }
}

/**
 * Save regions to localStorage
 */
function saveRegions() {
    if (!isLocalStorageAvailable()) {
        console.error('localStorage is not available');
        return false;
    }
    try {
        localStorage.setItem(STORAGE_KEYS.REGIONS, JSON.stringify(regions));
        return true;
    } catch (error) {
        console.error('Error saving regions:', error);
        return false;
    }
}

/**
 * Save encounters to localStorage
 */
function saveEncounters() {
    if (!isLocalStorageAvailable()) {
        console.error('localStorage is not available');
        return false;
    }
    try {
        localStorage.setItem(STORAGE_KEYS.ENCOUNTERS, JSON.stringify(encounters));
        return true;
    } catch (error) {
        console.error('Error saving encounters:', error);
        return false;
    }
}

/**
 * Save monsters to localStorage
 */
function saveMonsters() {
    if (!isLocalStorageAvailable()) {
        console.error('localStorage is not available');
        return false;
    }
    try {
        localStorage.setItem(STORAGE_KEYS.MONSTERS, JSON.stringify(monsters));
        return true;
    } catch (error) {
        console.error('Error saving monsters:', error);
        return false;
    }
}

/**
 * Initialize localStorage from JSON files (first-time setup)
 */
async function initializeFromJSON() {
    try {
        const [regionsResponse, encountersResponse, monstersResponse] = await Promise.all([
            fetch('data/regions.json'),
            fetch('data/encounters.json'),
            fetch('data/monsters.json')
        ]);

        if (!regionsResponse.ok || !encountersResponse.ok || !monstersResponse.ok) {
            throw new Error('Failed to fetch data files');
        }

        const regionsData = await regionsResponse.json();
        const encountersData = await encountersResponse.json();
        const monstersData = await monstersResponse.json();

        regions = regionsData.regions;
        encounters = encountersData.encounters;
        monsters = monstersData.monsters;

        // Save to localStorage
        saveRegions();
        saveEncounters();
        saveMonsters();
        localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');

        return true;
    } catch (error) {
        console.error('Error initializing from JSON:', error);
        throw error;
    }
}

/**
 * Reset to default data from JSON files
 */
async function resetToDefaults() {
    if (!confirm('This will delete all custom data and reset to default encounters and regions. Are you sure?')) {
        return false;
    }

    try {
        // Clear localStorage
        localStorage.removeItem(STORAGE_KEYS.REGIONS);
        localStorage.removeItem(STORAGE_KEYS.ENCOUNTERS);
        localStorage.removeItem(STORAGE_KEYS.MONSTERS);
        localStorage.removeItem(STORAGE_KEYS.INITIALIZED);

        // Reload from JSON
        await loadData();

        // Refresh UI
        populateRegionSelect();

        // Hide output section if visible
        document.getElementById('output-section').style.display = 'none';

        alert('Data has been reset to defaults successfully!');
        return true;
    } catch (error) {
        console.error('Error resetting to defaults:', error);
        alert('Failed to reset data. Please refresh the page.');
        return false;
    }
}

// Load data on page load
document.addEventListener('DOMContentLoaded', async () => {
    await loadData();
    initializeEventListeners();
});

/**
 * Load data from localStorage or JSON files
 */
async function loadData() {
    try {
        // Check if localStorage is available
        if (!isLocalStorageAvailable()) {
            throw new Error('localStorage is not available. Please use a modern browser.');
        }

        // Check if data is already in localStorage
        const isInitialized = localStorage.getItem(STORAGE_KEYS.INITIALIZED);

        if (isInitialized) {
            // Load from localStorage
            const regionsData = localStorage.getItem(STORAGE_KEYS.REGIONS);
            const encountersData = localStorage.getItem(STORAGE_KEYS.ENCOUNTERS);
            const monstersData = localStorage.getItem(STORAGE_KEYS.MONSTERS);

            if (regionsData && encountersData && monstersData) {
                regions = JSON.parse(regionsData);
                encounters = JSON.parse(encountersData);
                monsters = JSON.parse(monstersData);
                populateRegionSelect();
                return;
            } else {
                // localStorage is corrupted, reinitialize
                console.warn('localStorage data is corrupted, reinitializing...');
                await initializeFromJSON();
            }
        } else {
            // First time load - initialize from JSON files
            await initializeFromJSON();
        }

        populateRegionSelect();
    } catch (error) {
        console.error('Error loading data:', error);
        alert('Failed to load encounter data. Please make sure the data files are in the correct location and refresh the page.');
    }
}

/**
 * Populate region dropdown with options
 */
function populateRegionSelect() {
    const select = document.getElementById('region-select');
    regions.forEach(region => {
        const option = document.createElement('option');
        option.value = region.id;
        option.textContent = region.name;
        select.appendChild(option);
    });
}

/**
 * Initialize event listeners
 */
function initializeEventListeners() {
    // Existing listeners
    document.getElementById('region-select').addEventListener('change', onRegionChange);
    document.getElementById('generate-btn').addEventListener('click', generateEncounter);

    // Management bar buttons
    document.getElementById('create-encounter-btn').addEventListener('click', () => openEncounterForm());
    document.getElementById('create-region-btn').addEventListener('click', () => openRegionForm());
    document.getElementById('edit-encounters-btn').addEventListener('click', openEncounterManagement);
    document.getElementById('edit-regions-btn').addEventListener('click', openRegionManagement);
    document.getElementById('edit-monsters-btn').addEventListener('click', openMonsterManagement);
    document.getElementById('import-export-btn').addEventListener('click', openImportExport);
    document.getElementById('reset-defaults-btn').addEventListener('click', resetToDefaults);

    // Edit current encounter button
    document.getElementById('edit-current-btn').addEventListener('click', editCurrentEncounter);

    // Main modal controls
    document.getElementById('modal-close').addEventListener('click', closeModal);
    document.getElementById('modal-cancel').addEventListener('click', closeModal);
    document.getElementById('modal-save').addEventListener('click', handleModalSave);
    document.getElementById('modal-overlay').addEventListener('click', (e) => {
        if (e.target === e.currentTarget) {
            closeModal();
        }
    });

    // Confirmation modal controls
    document.getElementById('confirm-close').addEventListener('click', closeConfirmModal);
    document.getElementById('confirm-cancel').addEventListener('click', closeConfirmModal);
    document.getElementById('confirm-ok').addEventListener('click', handleConfirmOk);
    document.getElementById('confirm-overlay').addEventListener('click', (e) => {
        if (e.target === e.currentTarget) {
            closeConfirmModal();
        }
    });

    // ESC key to close modals
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (document.getElementById('modal-overlay').classList.contains('active')) {
                closeModal();
            }
            if (document.getElementById('confirm-overlay').classList.contains('active')) {
                closeConfirmModal();
            }
        }
    });
}

/**
 * Handle region selection change
 */
function onRegionChange(event) {
    const regionId = event.target.value;
    const region = regions.find(r => r.id === regionId);
    const descElement = document.getElementById('region-description');

    if (region) {
        descElement.textContent = region.description;
        descElement.style.display = 'block';
    } else {
        descElement.style.display = 'none';
    }
}

/**
 * Randomly select encounter type with weighted probability
 * @returns {string} 'hostile', 'neutral', or 'friendly'
 */
function selectEncounterType() {
    const random = Math.random() * 100;

    if (random < 60) {
        return 'hostile';  // 60% chance
    } else if (random < 85) {
        return 'neutral';  // 25% chance
    } else {
        return 'friendly'; // 15% chance
    }
}

/**
 * Main encounter generation function
 */
function generateEncounter() {
    const regionId = document.getElementById('region-select').value;
    const partySize = parseInt(document.getElementById('party-size').value);
    const partyLevel = parseInt(document.getElementById('party-level').value);

    // Validation
    if (!regionId) {
        alert('Please select a region');
        return;
    }

    if (!partySize || partySize < 1 || partySize > 8) {
        alert('Party size must be between 1 and 8');
        return;
    }

    if (!partyLevel || partyLevel < 1 || partyLevel > 20) {
        alert('Party level must be between 1 and 20');
        return;
    }

    // Select encounter type with weighted probability
    const encounterType = selectEncounterType();

    // Filter encounters by TYPE, region, and appropriate level
    const validEncounters = encounters.filter(enc =>
        enc.type === encounterType &&
        enc.region === regionId &&
        enc.minPartyLevel <= partyLevel &&
        enc.maxPartyLevel >= partyLevel
    );

    if (validEncounters.length === 0) {
        alert(`No ${encounterType} encounters found for this region and level combination. Try a different region or level.`);
        return;
    }

    // Select random encounter from valid options
    const selectedEncounter = validEncounters[Math.floor(Math.random() * validEncounters.length)];

    // Create encounter object based on type
    if (selectedEncounter.type === 'hostile') {
        // Generate monster counts within defined ranges
        const generatedMonsters = selectedEncounter.monsters.map(monster => ({
            name: monster.name,
            cr: monster.cr,
            count: Math.floor(Math.random() * (monster.count.max - monster.count.min + 1)) + monster.count.min
        }));

        // Calculate difficulty using D&D 5e rules
        const difficulty = calculateEncounterDifficulty(generatedMonsters, partySize, partyLevel);

        // Create hostile encounter object
        currentEncounter = {
            type: 'hostile',
            name: selectedEncounter.name,
            flavorText: selectedEncounter.flavorText,
            monsters: generatedMonsters,
            difficulty: difficulty
        };
    } else {
        // Create friendly or neutral encounter object
        currentEncounter = {
            type: selectedEncounter.type,
            name: selectedEncounter.name,
            flavorText: selectedEncounter.flavorText,
            interactionSuggestions: selectedEncounter.interactionSuggestions
        };
    }

    // Display the generated encounter
    displayEncounter();
}

/**
 * Display the generated encounter in the UI
 */
function displayEncounter() {
    if (!currentEncounter) return;

    // Show output section
    const outputSection = document.getElementById('output-section');
    outputSection.style.display = 'block';

    // Set encounter name
    document.getElementById('encounter-name').textContent = currentEncounter.name;

    // Set type badge (always shown)
    const typeBadge = document.getElementById('type-badge');
    typeBadge.textContent = currentEncounter.type.toUpperCase();
    typeBadge.className = `type-badge ${currentEncounter.type}`;

    // Set flavor text
    document.getElementById('encounter-flavor').textContent = currentEncounter.flavorText;

    // Get conditional sections
    const monstersSection = document.getElementById('monsters-section');
    const interactionSection = document.getElementById('interaction-section');
    const difficultyBadge = document.getElementById('difficulty-badge');
    const encounterStats = document.getElementById('encounter-stats');

    if (currentEncounter.type === 'hostile') {
        // Show hostile-specific elements
        monstersSection.style.display = 'block';
        difficultyBadge.style.display = 'inline-block';
        encounterStats.style.display = 'grid';
        interactionSection.style.display = 'none';

        // Set difficulty badge
        difficultyBadge.textContent = currentEncounter.difficulty.tier;
        difficultyBadge.className = `difficulty-badge ${currentEncounter.difficulty.tier.toLowerCase()}`;

        // Display monsters
        const monstersList = document.getElementById('monsters-list');
        monstersList.innerHTML = '';
        currentEncounter.monsters.forEach(monster => {
            const li = document.createElement('li');

            // Create clickable monster name
            const monsterLink = document.createElement('span');
            monsterLink.className = 'monster-name-link';
            monsterLink.textContent = monster.name;
            monsterLink.onclick = () => openMonsterStatBlock(monster.name);

            // Build the list item
            const countText = document.createTextNode(`${monster.count}x `);
            const crTag = document.createElement('span');
            crTag.className = 'cr-tag';
            crTag.textContent = ` (CR ${monster.cr})`;

            const strong = document.createElement('strong');
            strong.appendChild(countText);
            strong.appendChild(monsterLink);

            li.appendChild(strong);
            li.appendChild(crTag);
            monstersList.appendChild(li);
        });

        // Display XP stats
        document.getElementById('total-xp').textContent = currentEncounter.difficulty.totalXP.toLocaleString();
        document.getElementById('adjusted-xp').textContent = currentEncounter.difficulty.adjustedXP.toLocaleString();
    } else {
        // Show friendly/neutral elements
        monstersSection.style.display = 'none';
        difficultyBadge.style.display = 'none';
        encounterStats.style.display = 'none';
        interactionSection.style.display = 'block';

        // Display interaction suggestions
        const interactionList = document.getElementById('interaction-list');
        interactionList.innerHTML = '';
        currentEncounter.interactionSuggestions.forEach(suggestion => {
            const li = document.createElement('li');
            li.textContent = suggestion;
            interactionList.appendChild(li);
        });
    }

    // Scroll to output section
    outputSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// ============================================================================
// MODAL MANAGEMENT
// ============================================================================

let currentModalCallback = null;
let currentConfirmCallback = null;

/**
 * Open the main modal with custom content
 */
function openModal(title, contentHTML, saveCallback) {
    const overlay = document.getElementById('modal-overlay');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');
    const modalFooter = document.getElementById('modal-footer');

    modalTitle.textContent = title;
    modalBody.innerHTML = contentHTML;
    currentModalCallback = saveCallback;

    // Show or hide footer based on whether there's a save callback
    if (saveCallback) {
        modalFooter.style.display = 'flex';
    } else {
        modalFooter.style.display = 'none';
    }

    overlay.classList.add('active');

    // Focus first input
    setTimeout(() => {
        const firstInput = modalBody.querySelector('input, textarea, select');
        if (firstInput) firstInput.focus();
    }, 100);
}

/**
 * Close the main modal
 */
function closeModal() {
    const overlay = document.getElementById('modal-overlay');
    overlay.classList.remove('active');
    currentModalCallback = null;

    // Clear any error states
    document.querySelectorAll('.form-group.error').forEach(group => {
        group.classList.remove('error');
    });
}

/**
 * Handle modal save button click
 */
function handleModalSave() {
    if (currentModalCallback) {
        console.log('Calling modal save callback...');
        const result = currentModalCallback();
        console.log('Save callback result:', result);
        // Only close if callback returns true (validation passed)
        if (result !== false) {
            closeModal();
        }
    } else {
        console.error('No modal callback defined!');
    }
}

/**
 * Open confirmation modal
 */
function openConfirmModal(title, message, onConfirm) {
    const overlay = document.getElementById('confirm-overlay');
    const confirmTitle = document.getElementById('confirm-title');
    const confirmMessage = document.getElementById('confirm-message');

    confirmTitle.textContent = title;
    confirmMessage.textContent = message;
    currentConfirmCallback = onConfirm;

    overlay.classList.add('active');
}

/**
 * Close confirmation modal
 */
function closeConfirmModal() {
    const overlay = document.getElementById('confirm-overlay');
    overlay.classList.remove('active');
    currentConfirmCallback = null;
}

/**
 * Handle confirm button click
 */
function handleConfirmOk() {
    if (currentConfirmCallback) {
        currentConfirmCallback();
    }
    closeConfirmModal();
}

// ============================================================================
// MONSTER STAT BLOCK FUNCTIONS
// ============================================================================

/**
 * Open monster stat block modal
 */
function openMonsterStatBlock(monsterName) {
    // Look up monster in database
    const monster = monsters.find(m => m.name === monsterName);

    if (!monster) {
        // Monster not found - show "not available" message with create button
        const html = `
            <div class="stat-block-unavailable">
                <p><strong>Stat block not available</strong></p>
                <p>No stat block data found for "${monsterName}".</p>
                <button class="btn btn-primary" style="margin-top: 15px;"
                        onclick="createMonsterFromMissing('${monsterName.replace(/'/g, "\\'")}')">
                    Create Stat Block
                </button>
            </div>
        `;
        openModal(monsterName, html, null);
        return;
    }

    // Build stat block HTML
    const html = buildStatBlockHTML(monster);
    openModal(monster.name, html, null);
}

/**
 * Create monster from missing stat block
 * @param {string} monsterName - Name to pre-fill in the form
 */
function createMonsterFromMissing(monsterName) {
    closeModal(); // Close "not available" modal
    setTimeout(() => {
        openMonsterForm(null, {
            prefillName: monsterName,
            onSuccess: (createdName) => {
                // After creating, immediately show the stat block
                setTimeout(() => openMonsterStatBlock(createdName), 300);
            }
        });
    }, 300);
}

/**
 * Build D&D 5e stat block HTML
 */
function buildStatBlockHTML(monster) {
    // Helper function to calculate ability modifier
    const getModifier = (score) => {
        const mod = Math.floor((score - 10) / 2);
        return mod >= 0 ? `+${mod}` : `${mod}`;
    };

    // Start building HTML
    let html = '<div class="stat-block">';

    // Header: Size, Type, Alignment
    html += `<div class="stat-block-header">`;
    html += `<em>${monster.size} ${monster.type}${monster.subtype ? ` (${monster.subtype})` : ''}, ${monster.alignment}</em>`;
    html += `</div>`;

    html += `<div class="stat-block-divider"></div>`;

    // Armor Class
    html += `<div class="stat-block-line"><strong>Armor Class</strong> ${monster.armor_class}</div>`;

    // Hit Points
    html += `<div class="stat-block-line"><strong>Hit Points</strong> ${monster.hit_points.average} (${monster.hit_points.formula})</div>`;

    // Speed
    html += `<div class="stat-block-line"><strong>Speed</strong> ${formatSpeed(monster.speed)}</div>`;

    html += `<div class="stat-block-divider"></div>`;

    // Ability Scores
    html += `<table class="stat-block-abilities">`;
    html += `<tr>`;
    html += `<th>STR</th><th>DEX</th><th>CON</th><th>INT</th><th>WIS</th><th>CHA</th>`;
    html += `</tr>`;
    html += `<tr>`;
    html += `<td>${monster.ability_scores.str} (${getModifier(monster.ability_scores.str)})</td>`;
    html += `<td>${monster.ability_scores.dex} (${getModifier(monster.ability_scores.dex)})</td>`;
    html += `<td>${monster.ability_scores.con} (${getModifier(monster.ability_scores.con)})</td>`;
    html += `<td>${monster.ability_scores.int} (${getModifier(monster.ability_scores.int)})</td>`;
    html += `<td>${monster.ability_scores.wis} (${getModifier(monster.ability_scores.wis)})</td>`;
    html += `<td>${monster.ability_scores.cha} (${getModifier(monster.ability_scores.cha)})</td>`;
    html += `</tr>`;
    html += `</table>`;

    html += `<div class="stat-block-divider"></div>`;

    // Saving Throws (optional)
    if (monster.saving_throws && Object.keys(monster.saving_throws).length > 0) {
        const saves = Object.entries(monster.saving_throws)
            .map(([ability, bonus]) => `${ability.toUpperCase()} ${bonus >= 0 ? '+' : ''}${bonus}`)
            .join(', ');
        html += `<div class="stat-block-line"><strong>Saving Throws</strong> ${saves}</div>`;
    }

    // Skills (optional)
    if (monster.skills && Object.keys(monster.skills).length > 0) {
        const skills = Object.entries(monster.skills)
            .map(([skill, bonus]) => `${skill.charAt(0).toUpperCase() + skill.slice(1)} ${bonus >= 0 ? '+' : ''}${bonus}`)
            .join(', ');
        html += `<div class="stat-block-line"><strong>Skills</strong> ${skills}</div>`;
    }

    // Damage Vulnerabilities (optional)
    if (monster.damage_vulnerabilities && monster.damage_vulnerabilities.length > 0) {
        html += `<div class="stat-block-line"><strong>Damage Vulnerabilities</strong> ${monster.damage_vulnerabilities.join(', ')}</div>`;
    }

    // Damage Resistances (optional)
    if (monster.damage_resistances && monster.damage_resistances.length > 0) {
        html += `<div class="stat-block-line"><strong>Damage Resistances</strong> ${monster.damage_resistances.join(', ')}</div>`;
    }

    // Damage Immunities (optional)
    if (monster.damage_immunities && monster.damage_immunities.length > 0) {
        html += `<div class="stat-block-line"><strong>Damage Immunities</strong> ${monster.damage_immunities.join(', ')}</div>`;
    }

    // Condition Immunities (optional)
    if (monster.condition_immunities && monster.condition_immunities.length > 0) {
        html += `<div class="stat-block-line"><strong>Condition Immunities</strong> ${monster.condition_immunities.join(', ')}</div>`;
    }

    // Senses
    if (monster.senses) {
        const senses = [];
        if (monster.senses.blindsight) senses.push(`blindsight ${monster.senses.blindsight} ft.`);
        if (monster.senses.darkvision) senses.push(`darkvision ${monster.senses.darkvision} ft.`);
        if (monster.senses.tremorsense) senses.push(`tremorsense ${monster.senses.tremorsense} ft.`);
        if (monster.senses.truesight) senses.push(`truesight ${monster.senses.truesight} ft.`);
        if (monster.senses.passive_perception) senses.push(`passive Perception ${monster.senses.passive_perception}`);
        html += `<div class="stat-block-line"><strong>Senses</strong> ${senses.join(', ')}</div>`;
    }

    // Languages
    const languages = monster.languages && monster.languages.length > 0
        ? monster.languages.join(', ')
        : '—';
    html += `<div class="stat-block-line"><strong>Languages</strong> ${languages}</div>`;

    // Challenge Rating
    html += `<div class="stat-block-line"><strong>Challenge</strong> ${monster.challenge_rating} (${monster.experience_points.toLocaleString()} XP)</div>`;

    html += `<div class="stat-block-divider"></div>`;

    // Special Traits (optional)
    if (monster.special_traits && monster.special_traits.length > 0) {
        monster.special_traits.forEach(trait => {
            html += `<div class="stat-block-trait">`;
            html += `<strong>${trait.name}.</strong> ${trait.description}`;
            html += `</div>`;
        });
        html += `<div class="stat-block-divider"></div>`;
    }

    // Actions
    if (monster.actions && monster.actions.length > 0) {
        html += `<div class="stat-block-section-title">Actions</div>`;
        monster.actions.forEach(action => {
            html += `<div class="stat-block-trait">`;
            html += `<strong>${action.name}.</strong> ${action.description}`;
            html += `</div>`;
        });
    }

    // Reactions (optional)
    if (monster.reactions && monster.reactions.length > 0) {
        html += `<div class="stat-block-divider"></div>`;
        html += `<div class="stat-block-section-title">Reactions</div>`;
        monster.reactions.forEach(reaction => {
            html += `<div class="stat-block-trait">`;
            html += `<strong>${reaction.name}.</strong> ${reaction.description}`;
            html += `</div>`;
        });
    }

    // Legendary Actions (optional)
    if (monster.legendary_actions && monster.legendary_actions.actions.length > 0) {
        html += `<div class="stat-block-divider"></div>`;
        html += `<div class="stat-block-section-title">Legendary Actions</div>`;
        if (monster.legendary_actions.description) {
            html += `<div class="stat-block-trait">${monster.legendary_actions.description}</div>`;
        }
        monster.legendary_actions.actions.forEach(action => {
            html += `<div class="stat-block-trait">`;
            html += `<strong>${action.name}.</strong> ${action.description}`;
            html += `</div>`;
        });
    }

    html += `</div>`; // Close stat-block

    return html;
}

/**
 * Format speed object into readable string
 */
function formatSpeed(speed) {
    const parts = [];
    if (speed.walk) parts.push(`${speed.walk} ft.`);
    if (speed.fly) parts.push(`fly ${speed.fly} ft.`);
    if (speed.swim) parts.push(`swim ${speed.swim} ft.`);
    if (speed.climb) parts.push(`climb ${speed.climb} ft.`);
    if (speed.burrow) parts.push(`burrow ${speed.burrow} ft.`);
    return parts.join(', ');
}

// ============================================================================
// VALIDATION FUNCTIONS
// ============================================================================

/**
 * Validate region data
 */
function validateRegion(regionData, isEdit = false) {
    const errors = {};

    // ID validation
    if (!regionData.id || regionData.id.trim() === '') {
        errors.id = 'ID is required';
    } else if (!/^[a-z0-9_]+$/.test(regionData.id)) {
        errors.id = 'ID must contain only lowercase letters, numbers, and underscores';
    } else if (!isEdit && regions.find(r => r.id === regionData.id)) {
        errors.id = 'ID already exists';
    }

    // Name validation
    if (!regionData.name || regionData.name.trim() === '') {
        errors.name = 'Name is required';
    } else if (regionData.name.length < 2 || regionData.name.length > 100) {
        errors.name = 'Name must be between 2 and 100 characters';
    }

    // Description validation
    if (!regionData.description || regionData.description.trim() === '') {
        errors.description = 'Description is required';
    } else if (regionData.description.length < 10 || regionData.description.length > 500) {
        errors.description = 'Description must be between 10 and 500 characters';
    }

    return errors;
}

/**
 * Validate encounter data
 */
function validateEncounter(encounterData, isEdit = false) {
    const errors = {};

    // ID validation
    if (!encounterData.id || encounterData.id.trim() === '') {
        errors.id = 'ID is required';
    } else if (!isEdit && encounters.find(e => e.id === encounterData.id)) {
        errors.id = 'ID already exists';
    }

    // Name validation
    if (!encounterData.name || encounterData.name.trim() === '') {
        errors.name = 'Name is required';
    } else if (encounterData.name.length < 2 || encounterData.name.length > 100) {
        errors.name = 'Name must be between 2 and 100 characters';
    }

    // Type validation
    if (!encounterData.type || !['hostile', 'neutral', 'friendly'].includes(encounterData.type)) {
        errors.type = 'Valid encounter type is required';
    }

    // Region validation
    if (!encounterData.region || !regions.find(r => r.id === encounterData.region)) {
        errors.region = 'Valid region is required';
    }

    // Party level validation
    if (!encounterData.minPartyLevel || encounterData.minPartyLevel < 1 || encounterData.minPartyLevel > 20) {
        errors.minPartyLevel = 'Min party level must be between 1 and 20';
    }
    if (!encounterData.maxPartyLevel || encounterData.maxPartyLevel < 1 || encounterData.maxPartyLevel > 20) {
        errors.maxPartyLevel = 'Max party level must be between 1 and 20';
    }
    if (encounterData.minPartyLevel && encounterData.maxPartyLevel && encounterData.minPartyLevel > encounterData.maxPartyLevel) {
        errors.maxPartyLevel = 'Max party level must be greater than or equal to min party level';
    }

    // Flavor text validation
    if (!encounterData.flavorText || encounterData.flavorText.trim() === '') {
        errors.flavorText = 'Flavor text is required';
    } else if (encounterData.flavorText.length < 10) {
        errors.flavorText = 'Flavor text must be at least 10 characters';
    }

    // Type-specific validation
    if (encounterData.type === 'hostile') {
        if (!encounterData.monsters || encounterData.monsters.length === 0) {
            errors.monsters = 'At least one monster is required for hostile encounters';
        } else {
            encounterData.monsters.forEach((monster, index) => {
                if (!monster.name || monster.name.trim() === '') {
                    errors[`monster_${index}_name`] = 'Monster name is required';
                }
                if (monster.cr === undefined || monster.cr === null) {
                    errors[`monster_${index}_cr`] = 'Monster CR is required';
                }
                if (!monster.count || !monster.count.min || !monster.count.max) {
                    errors[`monster_${index}_count`] = 'Monster count min and max are required';
                } else if (monster.count.min > monster.count.max) {
                    errors[`monster_${index}_count`] = 'Min count must be less than or equal to max count';
                }
            });
        }
    } else {
        // Friendly or neutral
        if (!encounterData.interactionSuggestions || encounterData.interactionSuggestions.length === 0) {
            errors.interactionSuggestions = 'At least one interaction suggestion is required';
        } else {
            encounterData.interactionSuggestions.forEach((suggestion, index) => {
                if (!suggestion || suggestion.trim() === '') {
                    errors[`interaction_${index}`] = 'Interaction suggestion cannot be empty';
                }
            });
        }
    }

    return errors;
}

/**
 * Display validation errors in form
 */
function displayFormErrors(errors) {
    // Clear all previous errors
    document.querySelectorAll('.form-group.error').forEach(group => {
        group.classList.remove('error');
    });

    // Display new errors
    Object.keys(errors).forEach(fieldName => {
        const formGroup = document.querySelector(`[data-field="${fieldName}"]`);
        if (formGroup) {
            formGroup.classList.add('error');
            const errorElement = formGroup.querySelector('.form-error');
            if (errorElement) {
                errorElement.textContent = errors[fieldName];
            }
        }
    });

    return Object.keys(errors).length > 0;
}

// ============================================================================
// FORM BUILDERS
// ============================================================================

/**
 * Build region form HTML
 */
function buildRegionForm(regionData = null) {
    const isEdit = regionData !== null;
    const region = regionData || { id: '', name: '', description: '', encounterTypes: [] };

    return `
        <div class="form-group" data-field="id">
            <label for="form-region-id">ID ${isEdit ? '(read-only)' : ''}</label>
            <input type="text" id="form-region-id" value="${region.id}" ${isEdit ? 'readonly' : ''} placeholder="e.g., mystic_forest">
            <div class="form-help">Lowercase letters, numbers, and underscores only</div>
            <div class="form-error"></div>
        </div>

        <div class="form-group" data-field="name">
            <label for="form-region-name">Name</label>
            <input type="text" id="form-region-name" value="${region.name}" placeholder="e.g., Mystic Forest">
            <div class="form-error"></div>
        </div>

        <div class="form-group" data-field="description">
            <label for="form-region-description">Description</label>
            <textarea id="form-region-description" placeholder="Enter a detailed description of the region...">${region.description}</textarea>
            <div class="form-error"></div>
        </div>

        <div class="form-group" data-field="encounterTypes">
            <label>Encounter Types (optional)</label>
            <input type="text" id="form-region-encounter-types" value="${(region.encounterTypes || []).join(', ')}" placeholder="e.g., beasts, fey, undead">
            <div class="form-help">Comma-separated tags for categorization</div>
            <div class="form-error"></div>
        </div>
    `;
}

/**
 * Build encounter form HTML
 */
function buildEncounterForm(encounterData = null) {
    const isEdit = encounterData !== null;
    const encounter = encounterData || {
        id: '',
        name: '',
        type: 'hostile',
        region: '',
        minPartyLevel: 1,
        maxPartyLevel: 5,
        flavorText: '',
        tags: [],
        monsters: [{ name: '', cr: 1, count: { min: 1, max: 1 } }],
        interactionSuggestions: ['']
    };

    // Build region options
    const regionOptions = regions.map(r =>
        `<option value="${r.id}" ${r.id === encounter.region ? 'selected' : ''}>${r.name}</option>`
    ).join('');

    // CR options
    const crValues = [0, 0.125, 0.25, 0.5, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30];

    let formHTML = `
        <div class="form-group" data-field="id">
            <label for="form-encounter-id">ID ${isEdit ? '(read-only)' : ''}</label>
            <input type="text" id="form-encounter-id" value="${encounter.id}" ${isEdit ? 'readonly' : ''} placeholder="e.g., enc_goblin_ambush">
            <div class="form-error"></div>
        </div>

        <div class="form-group" data-field="name">
            <label for="form-encounter-name">Name</label>
            <input type="text" id="form-encounter-name" value="${encounter.name}" placeholder="e.g., Goblin Ambush">
            <div class="form-error"></div>
        </div>

        <div class="form-group" data-field="type">
            <label>Encounter Type</label>
            <div class="radio-group">
                <label>
                    <input type="radio" name="form-encounter-type" value="hostile" ${encounter.type === 'hostile' ? 'checked' : ''} onchange="updateEncounterFormType('hostile')">
                    Hostile (Combat)
                </label>
                <label>
                    <input type="radio" name="form-encounter-type" value="neutral" ${encounter.type === 'neutral' ? 'checked' : ''} onchange="updateEncounterFormType('neutral')">
                    Neutral
                </label>
                <label>
                    <input type="radio" name="form-encounter-type" value="friendly" ${encounter.type === 'friendly' ? 'checked' : ''} onchange="updateEncounterFormType('friendly')">
                    Friendly
                </label>
            </div>
            <div class="form-error"></div>
        </div>

        <div class="form-group" data-field="region">
            <label for="form-encounter-region">Region</label>
            <select id="form-encounter-region">
                <option value="">-- Select Region --</option>
                ${regionOptions}
            </select>
            <div class="form-error"></div>
        </div>

        <div class="form-row">
            <div class="form-group" data-field="minPartyLevel">
                <label for="form-encounter-min-level">Min Party Level</label>
                <input type="number" id="form-encounter-min-level" min="1" max="20" value="${encounter.minPartyLevel}">
                <div class="form-error"></div>
            </div>

            <div class="form-group" data-field="maxPartyLevel">
                <label for="form-encounter-max-level">Max Party Level</label>
                <input type="number" id="form-encounter-max-level" min="1" max="20" value="${encounter.maxPartyLevel}">
                <div class="form-error"></div>
            </div>
        </div>

        <div class="form-group" data-field="flavorText">
            <label for="form-encounter-flavor">Flavor Text</label>
            <textarea id="form-encounter-flavor" placeholder="Describe how this encounter unfolds...">${encounter.flavorText}</textarea>
            <div class="form-error"></div>
        </div>

        <div class="form-group" data-field="tags">
            <label for="form-encounter-tags">Tags (optional)</label>
            <input type="text" id="form-encounter-tags" value="${(encounter.tags || []).join(', ')}" placeholder="e.g., goblins, ambush, common">
            <div class="form-help">Comma-separated tags for categorization</div>
            <div class="form-error"></div>
        </div>

        <!-- Hostile-specific fields -->
        <div id="hostile-fields" style="display: ${encounter.type === 'hostile' ? 'block' : 'none'};">
            <h3>Monsters</h3>
            <div id="monsters-container">
    `;

    // Add monster fields for hostile encounters
    if (encounter.type === 'hostile') {
        encounter.monsters.forEach((monster, index) => {
            const crOptions = crValues.map(cr =>
                `<option value="${cr}" ${cr === monster.cr ? 'selected' : ''}>${cr}</option>`
            ).join('');

            // Filter monsters by CR (equal to or lower than selected CR)
            const availableMonsters = monsters.filter(m => m.challenge_rating <= monster.cr);
            const monsterOptions = availableMonsters.map(m =>
                `<option value="${m.name}" ${m.name === monster.name ? 'selected' : ''}>${m.name} (CR ${m.challenge_rating})</option>`
            ).join('');

            formHTML += `
                <div class="array-field" data-monster-index="${index}">
                    <div class="array-field-header">
                        <h4>Monster ${index + 1}</h4>
                        <button type="button" class="btn-remove" onclick="removeMonster(${index})">Remove</button>
                    </div>
                    <div class="form-row-3">
                        <div class="form-group" data-field="monster_${index}_cr">
                            <label>CR</label>
                            <select class="monster-cr" onchange="updateMonsterDropdown(${index})">
                                ${crOptions}
                            </select>
                            <div class="form-error"></div>
                        </div>
                        <div class="form-group" data-field="monster_${index}_count">
                            <label>Min Count</label>
                            <input type="number" class="monster-min" min="1" value="${monster.count.min}">
                            <div class="form-error"></div>
                        </div>
                        <div class="form-group">
                            <label>Max Count</label>
                            <input type="number" class="monster-max" min="1" value="${monster.count.max}">
                        </div>
                    </div>
                    <div class="form-group" data-field="monster_${index}_name">
                        <label>Select Monster</label>
                        <select class="monster-name">
                            <option value="">-- Select a Monster --</option>
                            ${monsterOptions}
                        </select>
                        <div class="form-error"></div>
                    </div>
                </div>
            `;
        });
    }

    formHTML += `
            </div>
            <div style="display: flex; gap: 10px; margin-top: 10px;">
                <button type="button" class="btn-add" onclick="addMonster()">+ Add Monster Slot</button>
                <button type="button" class="btn btn-secondary" onclick="createMonsterInline()">+ Create New Monster</button>
            </div>
        </div>

        <!-- Friendly/Neutral-specific fields -->
        <div id="interaction-fields" style="display: ${encounter.type !== 'hostile' ? 'block' : 'none'};">
            <h3>Interaction Suggestions</h3>
            <div id="interactions-container">
    `;

    // Add interaction fields for friendly/neutral encounters
    if (encounter.type !== 'hostile') {
        encounter.interactionSuggestions.forEach((suggestion, index) => {
            formHTML += `
                <div class="array-field" data-interaction-index="${index}">
                    <div class="array-field-header">
                        <h4>Suggestion ${index + 1}</h4>
                        <button type="button" class="btn-remove" onclick="removeInteraction(${index})">Remove</button>
                    </div>
                    <div class="form-group" data-field="interaction_${index}">
                        <textarea class="interaction-text" placeholder="Enter an interaction suggestion...">${suggestion}</textarea>
                        <div class="form-error"></div>
                    </div>
                </div>
            `;
        });
    }

    formHTML += `
            </div>
            <button type="button" class="btn-add" onclick="addInteraction()">+ Add Interaction</button>
        </div>
    `;

    return formHTML;
}

/**
 * Create monster inline from encounter form
 */
function createMonsterInline() {
    // Capture current encounter form state
    const encounterFormState = captureEncounterFormState();

    if (!encounterFormState) {
        alert('Error capturing form state');
        return;
    }

    // Close encounter form modal
    closeModal();

    // Open monster form after a short delay
    setTimeout(() => {
        openMonsterForm(null, {
            isInline: true,
            onSuccess: (createdMonsterName) => {
                // Reopen encounter form with saved state after monster is created
                setTimeout(() => {
                    restoreEncounterForm(encounterFormState, createdMonsterName);
                }, 300);
            }
        });
    }, 300);
}

/**
 * Capture encounter form state
 */
function captureEncounterFormState() {
    const idElement = document.getElementById('form-encounter-id');
    const nameElement = document.getElementById('form-encounter-name');
    const typeRadio = document.querySelector('input[name="form-encounter-type"]:checked');
    const regionSelect = document.getElementById('form-encounter-region');
    const minLevelElement = document.getElementById('form-encounter-min-level');
    const maxLevelElement = document.getElementById('form-encounter-max-level');
    const descElement = document.getElementById('form-encounter-description');
    const flavorElement = document.getElementById('form-encounter-flavor');
    const tagsElement = document.getElementById('form-encounter-tags');

    if (!idElement || !nameElement || !typeRadio) {
        return null;
    }

    const state = {
        id: idElement.value,
        name: nameElement.value,
        type: typeRadio.value,
        region: regionSelect ? regionSelect.value : '',
        minPartyLevel: minLevelElement ? minLevelElement.value : '',
        maxPartyLevel: maxLevelElement ? maxLevelElement.value : '',
        description: descElement ? descElement.value : '',
        flavor: flavorElement ? flavorElement.value : '',
        tags: tagsElement ? tagsElement.value : '',
        monsters: [],
        interactionSuggestions: [],
        isEdit: idElement.hasAttribute('readonly')
    };

    // Capture monsters if hostile
    if (state.type === 'hostile') {
        const monsterFields = document.querySelectorAll('#monsters-container .array-field');
        monsterFields.forEach(field => {
            const nameInput = field.querySelector('.monster-name');
            const crSelect = field.querySelector('.monster-cr');
            const minInput = field.querySelector('.monster-min');
            const maxInput = field.querySelector('.monster-max');

            if (nameInput && crSelect) {
                state.monsters.push({
                    name: nameInput.value,
                    cr: parseFloat(crSelect.value),
                    count: {
                        min: minInput ? parseInt(minInput.value) : 1,
                        max: maxInput ? parseInt(maxInput.value) : 1
                    }
                });
            }
        });
    }

    // Capture interaction suggestions if friendly/neutral
    if (state.type !== 'hostile') {
        const interactionFields = document.querySelectorAll('#interactions-container .array-field');
        interactionFields.forEach(field => {
            const textarea = field.querySelector('.interaction-text');
            if (textarea) {
                state.interactionSuggestions.push(textarea.value);
            }
        });
    }

    return state;
}

/**
 * Restore encounter form with saved state and optionally add new monster
 */
function restoreEncounterForm(state, newMonsterName = null) {
    // Convert state back to encounter format
    const encounter = {
        id: state.id,
        name: state.name,
        type: state.type,
        region: state.region,
        minPartyLevel: parseInt(state.minPartyLevel) || 1,
        maxPartyLevel: parseInt(state.maxPartyLevel) || 5,
        description: state.description,
        flavor: state.flavor,
        tags: state.tags.split(',').map(t => t.trim()).filter(t => t !== ''),
        monsters: state.monsters,
        interactionSuggestions: state.interactionSuggestions
    };

    // If a new monster was created, add it to the monsters array
    if (newMonsterName && state.type === 'hostile') {
        encounter.monsters.push({
            name: newMonsterName,
            cr: 1,
            count: { min: 1, max: 1 }
        });
    }

    // Reopen the encounter form
    openEncounterForm(state.isEdit ? encounter : null);

    // Restore field values after modal opens
    setTimeout(() => {
        // Restore basic fields
        document.getElementById('form-encounter-id').value = state.id;
        document.getElementById('form-encounter-name').value = state.name;

        // Restore type radio button
        const typeRadio = document.querySelector(`input[name="form-encounter-type"][value="${state.type}"]`);
        if (typeRadio) {
            typeRadio.checked = true;
        }

        if (document.getElementById('form-encounter-region')) {
            document.getElementById('form-encounter-region').value = state.region;
        }
        if (document.getElementById('form-encounter-min-level')) {
            document.getElementById('form-encounter-min-level').value = state.minPartyLevel;
        }
        if (document.getElementById('form-encounter-max-level')) {
            document.getElementById('form-encounter-max-level').value = state.maxPartyLevel;
        }
        if (document.getElementById('form-encounter-description')) {
            document.getElementById('form-encounter-description').value = state.description;
        }
        if (document.getElementById('form-encounter-flavor')) {
            document.getElementById('form-encounter-flavor').value = state.flavor;
        }
        if (document.getElementById('form-encounter-tags')) {
            document.getElementById('form-encounter-tags').value = state.tags;
        }

        // Trigger type change to show correct fields
        updateEncounterFormType(state.type);

        // Restore monsters
        if (state.type === 'hostile' && encounter.monsters.length > 0) {
            // Clear existing monster fields
            document.getElementById('monsters-container').innerHTML = '';

            // Add back all monsters
            encounter.monsters.forEach((monster, index) => {
                if (index > 0) {
                    addMonster(); // Add fields for additional monsters
                }
            });

            // Populate monster data
            setTimeout(() => {
                const monsterFields = document.querySelectorAll('#monsters-container .array-field');
                encounter.monsters.forEach((monster, index) => {
                    if (monsterFields[index]) {
                        const field = monsterFields[index];
                        const nameSelect = field.querySelector('.monster-name');
                        const crSelect = field.querySelector('.monster-cr');
                        const minInput = field.querySelector('.monster-min');
                        const maxInput = field.querySelector('.monster-max');

                        // Set CR first
                        if (crSelect) crSelect.value = monster.cr;

                        // Update monster dropdown based on CR
                        updateMonsterDropdown(index);

                        // Then set the monster name
                        if (nameSelect) nameSelect.value = monster.name;

                        // Set counts
                        if (minInput) minInput.value = monster.count.min;
                        if (maxInput) maxInput.value = monster.count.max;
                    }
                });
            }, 100);
        }

        // Restore interaction suggestions
        if (state.type !== 'hostile' && state.interactionSuggestions.length > 0) {
            // Clear existing interaction fields
            document.getElementById('interactions-container').innerHTML = '';

            // Add back all interactions
            state.interactionSuggestions.forEach((suggestion, index) => {
                if (index > 0) {
                    addInteraction();
                }
            });

            // Populate interaction data
            setTimeout(() => {
                const interactionFields = document.querySelectorAll('#interactions-container .array-field');
                state.interactionSuggestions.forEach((suggestion, index) => {
                    if (interactionFields[index]) {
                        const textarea = interactionFields[index].querySelector('.interaction-text');
                        if (textarea) {
                            textarea.value = suggestion;
                        }
                    }
                });
            }, 100);
        }
    }, 100);
}

/**
 * Update encounter form when type changes
 */
function updateEncounterFormType(newType) {
    const hostileFields = document.getElementById('hostile-fields');
    const interactionFields = document.getElementById('interaction-fields');

    if (newType === 'hostile') {
        hostileFields.style.display = 'block';
        interactionFields.style.display = 'none';
    } else {
        hostileFields.style.display = 'none';
        interactionFields.style.display = 'block';
    }
}

/**
 * Add a new monster field
 */
function addMonster() {
    const container = document.getElementById('monsters-container');
    const index = container.children.length;
    const crValues = [0, 0.125, 0.25, 0.5, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30];
    const crOptions = crValues.map(cr => `<option value="${cr}">${cr}</option>`).join('');

    // Get monsters with CR <= 1 (default CR)
    const defaultCR = 1;
    const availableMonsters = monsters.filter(m => m.challenge_rating <= defaultCR);
    const monsterOptions = availableMonsters.map(m =>
        `<option value="${m.name}">${m.name} (CR ${m.challenge_rating})</option>`
    ).join('');

    const monsterHTML = `
        <div class="array-field" data-monster-index="${index}">
            <div class="array-field-header">
                <h4>Monster ${index + 1}</h4>
                <button type="button" class="btn-remove" onclick="removeMonster(${index})">Remove</button>
            </div>
            <div class="form-row-3">
                <div class="form-group" data-field="monster_${index}_cr">
                    <label>CR</label>
                    <select class="monster-cr" onchange="updateMonsterDropdown(${index})">
                        ${crOptions}
                    </select>
                    <div class="form-error"></div>
                </div>
                <div class="form-group" data-field="monster_${index}_count">
                    <label>Min Count</label>
                    <input type="number" class="monster-min" min="1" value="1">
                    <div class="form-error"></div>
                </div>
                <div class="form-group">
                    <label>Max Count</label>
                    <input type="number" class="monster-max" min="1" value="1">
                </div>
            </div>
            <div class="form-group" data-field="monster_${index}_name">
                <label>Select Monster</label>
                <select class="monster-name">
                    <option value="">-- Select a Monster --</option>
                    ${monsterOptions}
                </select>
                <div class="form-error"></div>
            </div>
        </div>
    `;

    container.insertAdjacentHTML('beforeend', monsterHTML);
}

/**
 * Update monster dropdown based on selected CR
 */
function updateMonsterDropdown(monsterIndex) {
    const monsterField = document.querySelector(`[data-monster-index="${monsterIndex}"]`);
    if (!monsterField) return;

    const crSelect = monsterField.querySelector('.monster-cr');
    const monsterSelect = monsterField.querySelector('.monster-name');

    if (!crSelect || !monsterSelect) return;

    const selectedCR = parseFloat(crSelect.value);
    const currentMonsterName = monsterSelect.value;

    // Filter monsters by CR (equal to or lower than selected CR)
    const availableMonsters = monsters.filter(m => m.challenge_rating <= selectedCR);

    // Rebuild dropdown options
    let options = '<option value="">-- Select a Monster --</option>';
    availableMonsters.forEach(m => {
        const selected = m.name === currentMonsterName ? 'selected' : '';
        options += `<option value="${m.name}" ${selected}>${m.name} (CR ${m.challenge_rating})</option>`;
    });

    monsterSelect.innerHTML = options;

    // If the previously selected monster is no longer valid for the new CR, reset to empty
    if (currentMonsterName && !availableMonsters.find(m => m.name === currentMonsterName)) {
        monsterSelect.value = '';
    }
}

/**
 * Remove a monster field
 */
function removeMonster(index) {
    const monster = document.querySelector(`[data-monster-index="${index}"]`);
    if (monster) {
        monster.remove();
        // Renumber remaining monsters
        document.querySelectorAll('#monsters-container .array-field').forEach((field, newIndex) => {
            field.querySelector('h4').textContent = `Monster ${newIndex + 1}`;
        });
    }
}

/**
 * Add a new interaction field
 */
function addInteraction() {
    const container = document.getElementById('interactions-container');
    const index = container.children.length;

    const interactionHTML = `
        <div class="array-field" data-interaction-index="${index}">
            <div class="array-field-header">
                <h4>Suggestion ${index + 1}</h4>
                <button type="button" class="btn-remove" onclick="removeInteraction(${index})">Remove</button>
            </div>
            <div class="form-group" data-field="interaction_${index}">
                <textarea class="interaction-text" placeholder="Enter an interaction suggestion..."></textarea>
                <div class="form-error"></div>
            </div>
        </div>
    `;

    container.insertAdjacentHTML('beforeend', interactionHTML);
}

/**
 * Remove an interaction field
 */
function removeInteraction(index) {
    const interaction = document.querySelector(`[data-interaction-index="${index}"]`);
    if (interaction) {
        interaction.remove();
        // Renumber remaining interactions
        document.querySelectorAll('#interactions-container .array-field').forEach((field, newIndex) => {
            field.querySelector('h4').textContent = `Suggestion ${newIndex + 1}`;
        });
    }
}

// ============================================================================
// CRUD OPERATIONS - REGIONS
// ============================================================================

/**
 * Open region form for creating or editing
 */
function openRegionForm(regionData = null) {
    const isEdit = regionData !== null;
    const title = isEdit ? 'Edit Region' : 'Create New Region';
    const formHTML = buildRegionForm(regionData);

    openModal(title, formHTML, () => {
        return saveRegionFromForm(isEdit, regionData ? regionData.id : null);
    });
}

/**
 * Save region from form data
 */
function saveRegionFromForm(isEdit, originalId) {
    console.log('saveRegionFromForm called:', { isEdit, originalId });

    // Collect form data with error checking
    const idElement = document.getElementById('form-region-id');
    const nameElement = document.getElementById('form-region-name');
    const descriptionElement = document.getElementById('form-region-description');
    const encounterTypesElement = document.getElementById('form-region-encounter-types');

    console.log('Form elements found:', {
        id: !!idElement,
        name: !!nameElement,
        description: !!descriptionElement,
        encounterTypes: !!encounterTypesElement
    });

    if (!idElement || !nameElement || !descriptionElement || !encounterTypesElement) {
        console.error('Missing form elements!');
        alert('Error: Form elements not found. Please close and reopen the form.');
        return false;
    }

    console.log('Element details:', {
        idElement: idElement,
        nameElement: nameElement,
        descriptionElement: descriptionElement,
        encounterTypesElement: encounterTypesElement
    });

    console.log('Element values:', {
        id: idElement.value,
        name: nameElement.value,
        description: descriptionElement.value,
        encounterTypes: encounterTypesElement.value
    });

    console.log('Description element tagName:', descriptionElement.tagName);
    console.log('Description element type:', descriptionElement.type);

    const regionData = {
        id: (idElement.value || '').trim(),
        name: (nameElement.value || '').trim(),
        description: (descriptionElement.value || '').trim(),
        encounterTypes: (encounterTypesElement.value || '')
            .split(',')
            .map(t => t.trim())
            .filter(t => t !== '')
    };

    console.log('Collected region data:', regionData);

    // Validate
    const errors = validateRegion(regionData, isEdit);
    console.log('Validation errors:', errors);

    if (displayFormErrors(errors)) {
        console.log('Validation failed, not saving');
        return false; // Don't close modal
    }

    if (isEdit) {
        // Update existing region
        const index = regions.findIndex(r => r.id === originalId);
        if (index !== -1) {
            regions[index] = regionData;
        }
    } else {
        // Add new region
        regions.push(regionData);
    }

    // Save to localStorage
    saveRegions();

    // Refresh region dropdown
    populateRegionSelect();

    console.log('Region saved successfully! Total regions:', regions.length);
    alert(isEdit ? 'Region updated successfully!' : 'Region created successfully!');
    return true; // Close modal
}

/**
 * Open region management view
 */
function openRegionManagement() {
    let tableHTML = `
        <div class="search-box">
            <input type="text" id="region-search" placeholder="Search regions..." onkeyup="filterRegionTable()">
        </div>
        <table class="management-table">
            <thead>
                <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Description</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody id="region-table-body">
    `;

    regions.forEach(region => {
        const shortDesc = region.description.length > 60
            ? region.description.substring(0, 60) + '...'
            : region.description;

        tableHTML += `
            <tr data-region-id="${region.id}">
                <td>${region.id}</td>
                <td>${region.name}</td>
                <td>${shortDesc}</td>
                <td class="actions">
                    <button class="btn-icon" onclick="editRegion('${region.id}')" title="Edit">✏️</button>
                    <button class="btn-icon delete" onclick="deleteRegion('${region.id}')" title="Delete">🗑️</button>
                </td>
            </tr>
        `;
    });

    tableHTML += `
            </tbody>
        </table>
    `;

    // Open modal without save button
    openModal('Manage Regions', tableHTML, null);
}

/**
 * Filter region table based on search
 */
function filterRegionTable() {
    const searchTerm = document.getElementById('region-search').value.toLowerCase();
    const rows = document.querySelectorAll('#region-table-body tr');

    rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(searchTerm) ? '' : 'none';
    });
}

/**
 * Edit a region
 */
function editRegion(regionId) {
    const region = regions.find(r => r.id === regionId);
    if (region) {
        closeModal(); // Close management view
        setTimeout(() => openRegionForm(region), 300);
    }
}

/**
 * Delete a region
 */
function deleteRegion(regionId) {
    // Check if any encounters reference this region
    const referencingEncounters = encounters.filter(e => e.region === regionId);

    if (referencingEncounters.length > 0) {
        alert(`Cannot delete region: ${referencingEncounters.length} encounter(s) reference this region. Delete those encounters first.`);
        return;
    }

    const region = regions.find(r => r.id === regionId);
    if (!region) return;

    openConfirmModal(
        'Delete Region',
        `Are you sure you want to delete "${region.name}"? This action cannot be undone.`,
        () => {
            const index = regions.findIndex(r => r.id === regionId);
            if (index !== -1) {
                regions.splice(index, 1);
                saveRegions();
                populateRegionSelect();

                // Refresh the table
                closeModal();
                setTimeout(() => openRegionManagement(), 300);
            }
        }
    );
}

// ============================================================================
// CRUD OPERATIONS - ENCOUNTERS
// ============================================================================

/**
 * Open encounter form for creating or editing
 */
function openEncounterForm(encounterData = null) {
    const isEdit = encounterData !== null;
    const title = isEdit ? 'Edit Encounter' : 'Create New Encounter';
    const formHTML = buildEncounterForm(encounterData);

    openModal(title, formHTML, () => {
        return saveEncounterFromForm(isEdit, encounterData ? encounterData.id : null);
    });
}

/**
 * Save encounter from form data
 */
function saveEncounterFromForm(isEdit, originalId) {
    console.log('saveEncounterFromForm called:', { isEdit, originalId });

    // Collect form data with error checking
    const typeRadio = document.querySelector('input[name="form-encounter-type"]:checked');
    const idElement = document.getElementById('form-encounter-id');
    const nameElement = document.getElementById('form-encounter-name');
    const regionElement = document.getElementById('form-encounter-region');
    const minLevelElement = document.getElementById('form-encounter-min-level');
    const maxLevelElement = document.getElementById('form-encounter-max-level');
    const flavorElement = document.getElementById('form-encounter-flavor');
    const tagsElement = document.getElementById('form-encounter-tags');

    console.log('Form elements found:', {
        typeRadio: !!typeRadio,
        id: !!idElement,
        name: !!nameElement,
        region: !!regionElement,
        minLevel: !!minLevelElement,
        maxLevel: !!maxLevelElement,
        flavor: !!flavorElement,
        tags: !!tagsElement
    });

    if (!typeRadio || !idElement || !nameElement || !regionElement || !minLevelElement || !maxLevelElement || !flavorElement || !tagsElement) {
        console.error('Missing form elements!');
        alert('Error: Form elements not found. Please close and reopen the form.');
        return false;
    }

    console.log('Element values:', {
        type: typeRadio.value,
        id: idElement.value,
        name: nameElement.value,
        region: regionElement.value,
        minLevel: minLevelElement.value,
        maxLevel: maxLevelElement.value,
        flavor: flavorElement.value,
        tags: tagsElement.value
    });

    const encounterType = typeRadio.value;

    const encounterData = {
        id: (idElement.value || '').trim(),
        name: (nameElement.value || '').trim(),
        type: encounterType,
        region: regionElement.value || '',
        minPartyLevel: parseInt(minLevelElement.value) || 1,
        maxPartyLevel: parseInt(maxLevelElement.value) || 20,
        flavorText: (flavorElement.value || '').trim(),
        tags: (tagsElement.value || '')
            .split(',')
            .map(t => t.trim())
            .filter(t => t !== '')
    };

    console.log('Collected encounter data:', encounterData);

    // Add type-specific data
    if (encounterType === 'hostile') {
        encounterData.monsters = [];
        document.querySelectorAll('#monsters-container .array-field').forEach(field => {
            const monster = {
                name: field.querySelector('.monster-name').value.trim(),
                cr: parseFloat(field.querySelector('.monster-cr').value),
                count: {
                    min: parseInt(field.querySelector('.monster-min').value),
                    max: parseInt(field.querySelector('.monster-max').value)
                }
            };
            encounterData.monsters.push(monster);
        });
    } else {
        encounterData.interactionSuggestions = [];
        document.querySelectorAll('#interactions-container .array-field').forEach(field => {
            const suggestion = field.querySelector('.interaction-text').value.trim();
            if (suggestion) {
                encounterData.interactionSuggestions.push(suggestion);
            }
        });
    }

    // Validate
    const errors = validateEncounter(encounterData, isEdit);
    if (displayFormErrors(errors)) {
        return false; // Don't close modal
    }

    if (isEdit) {
        // Update existing encounter
        const index = encounters.findIndex(e => e.id === originalId);
        if (index !== -1) {
            encounters[index] = encounterData;
        }
    } else {
        // Add new encounter
        encounters.push(encounterData);
    }

    // Save to localStorage
    saveEncounters();

    alert(isEdit ? 'Encounter updated successfully!' : 'Encounter created successfully!');
    return true; // Close modal
}

/**
 * Open encounter management view
 */
function openEncounterManagement() {
    let tableHTML = `
        <div class="search-box">
            <input type="text" id="encounter-search" placeholder="Search encounters..." onkeyup="filterEncounterTable()">
        </div>
        <table class="management-table">
            <thead>
                <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Type</th>
                    <th>Region</th>
                    <th>Level</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody id="encounter-table-body">
    `;

    encounters.forEach(encounter => {
        const region = regions.find(r => r.id === encounter.region);
        const regionName = region ? region.name : encounter.region;

        tableHTML += `
            <tr data-encounter-id="${encounter.id}">
                <td>${encounter.id}</td>
                <td>${encounter.name}</td>
                <td><span class="type-badge ${encounter.type}">${encounter.type.toUpperCase()}</span></td>
                <td>${regionName}</td>
                <td>${encounter.minPartyLevel}-${encounter.maxPartyLevel}</td>
                <td class="actions">
                    <button class="btn-icon" onclick="editEncounter('${encounter.id}')" title="Edit">✏️</button>
                    <button class="btn-icon delete" onclick="deleteEncounter('${encounter.id}')" title="Delete">🗑️</button>
                </td>
            </tr>
        `;
    });

    tableHTML += `
            </tbody>
        </table>
    `;

    // Open modal without save button
    openModal('Manage Encounters', tableHTML, null);
}

/**
 * Open monster management view
 */
// Pagination state for monster management
let monsterManagementState = {
    currentPage: 1,
    itemsPerPage: 50,
    searchTerm: ''
};

function openMonsterManagement(page = 1) {
    monsterManagementState.currentPage = page;

    // Filter monsters by search term
    const searchTerm = monsterManagementState.searchTerm.toLowerCase();
    const filteredMonsters = monsters.filter(monster => {
        if (!searchTerm) return true;
        const text = `${monster.name} ${monster.size} ${monster.type} ${monster.subtype || ''} ${monster.challenge_rating}`.toLowerCase();
        return text.includes(searchTerm);
    });

    // Calculate pagination
    const totalMonsters = filteredMonsters.length;
    const totalPages = Math.ceil(totalMonsters / monsterManagementState.itemsPerPage);
    const startIndex = (page - 1) * monsterManagementState.itemsPerPage;
    const endIndex = Math.min(startIndex + monsterManagementState.itemsPerPage, totalMonsters);
    const monstersToDisplay = filteredMonsters.slice(startIndex, endIndex);

    let tableHTML = `
        <div class="search-box">
            <input type="text" id="monster-search" placeholder="Search monsters..."
                   value="${monsterManagementState.searchTerm}"
                   onkeyup="updateMonsterSearch(this.value)">
        </div>
        <div class="pagination-info">
            Showing ${totalMonsters > 0 ? startIndex + 1 : 0}-${endIndex} of ${totalMonsters} monsters
        </div>
        <table class="management-table">
            <thead>
                <tr>
                    <th>Name</th>
                    <th>Size</th>
                    <th>Type</th>
                    <th>CR</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody id="monster-table-body">
    `;

    monstersToDisplay.forEach(monster => {
        tableHTML += `
            <tr data-monster-id="${monster.name}">
                <td>${monster.name}</td>
                <td>${monster.size}</td>
                <td>${monster.type}${monster.subtype ? ` (${monster.subtype})` : ''}</td>
                <td>${monster.challenge_rating}</td>
                <td class="actions">
                    <button class="btn-icon" onclick="editMonster('${monster.name.replace(/'/g, "\\'")}')" title="Edit">✏️</button>
                    <button class="btn-icon delete" onclick="deleteMonster('${monster.name.replace(/'/g, "\\'")}')" title="Delete">🗑️</button>
                </td>
            </tr>
        `;
    });

    tableHTML += `
            </tbody>
        </table>
    `;

    // Add pagination controls if needed
    if (totalPages > 1) {
        tableHTML += `<div class="pagination">`;

        // Previous button
        if (page > 1) {
            tableHTML += `<button class="pagination-btn" onclick="openMonsterManagement(${page - 1})">« Previous</button>`;
        } else {
            tableHTML += `<button class="pagination-btn" disabled>« Previous</button>`;
        }

        // Page numbers
        const maxPageButtons = 7;
        let startPage = Math.max(1, page - Math.floor(maxPageButtons / 2));
        let endPage = Math.min(totalPages, startPage + maxPageButtons - 1);

        // Adjust start if we're near the end
        if (endPage - startPage < maxPageButtons - 1) {
            startPage = Math.max(1, endPage - maxPageButtons + 1);
        }

        // First page + ellipsis
        if (startPage > 1) {
            tableHTML += `<button class="pagination-btn" onclick="openMonsterManagement(1)">1</button>`;
            if (startPage > 2) {
                tableHTML += `<span class="pagination-ellipsis">...</span>`;
            }
        }

        // Page number buttons
        for (let i = startPage; i <= endPage; i++) {
            if (i === page) {
                tableHTML += `<button class="pagination-btn active">${i}</button>`;
            } else {
                tableHTML += `<button class="pagination-btn" onclick="openMonsterManagement(${i})">${i}</button>`;
            }
        }

        // Ellipsis + last page
        if (endPage < totalPages) {
            if (endPage < totalPages - 1) {
                tableHTML += `<span class="pagination-ellipsis">...</span>`;
            }
            tableHTML += `<button class="pagination-btn" onclick="openMonsterManagement(${totalPages})">${totalPages}</button>`;
        }

        // Next button
        if (page < totalPages) {
            tableHTML += `<button class="pagination-btn" onclick="openMonsterManagement(${page + 1})">Next »</button>`;
        } else {
            tableHTML += `<button class="pagination-btn" disabled>Next »</button>`;
        }

        tableHTML += `</div>`;
    }

    tableHTML += `
        <div style="margin-top: 20px;">
            <button class="btn btn-primary" onclick="openMonsterForm()">+ Create Monster</button>
        </div>
    `;

    // Open modal without save button
    openModal('Manage Monsters', tableHTML, null);
}

/**
 * Update monster search and refresh display
 */
function updateMonsterSearch(searchTerm) {
    monsterManagementState.searchTerm = searchTerm;
    monsterManagementState.currentPage = 1; // Reset to first page on new search
    openMonsterManagement(1);
}

/**
 * Edit a monster
 */
function editMonster(monsterName) {
    const monster = monsters.find(m => m.name === monsterName);
    if (monster) {
        closeModal(); // Close management view
        setTimeout(() => openMonsterForm(monster), 300);
    }
}

/**
 * Delete a monster
 */
function deleteMonster(monsterName) {
    // Check if monster is referenced in any encounters
    const referencedEncounters = encounters.filter(enc => {
        if (enc.type === 'hostile' && enc.monsters) {
            return enc.monsters.some(m => m.name === monsterName);
        }
        return false;
    });

    if (referencedEncounters.length > 0) {
        const encounterNames = referencedEncounters.map(e => e.name).join(', ');
        alert(`Cannot delete monster "${monsterName}". It is referenced in the following encounters: ${encounterNames}\n\nPlease remove the monster from these encounters first.`);
        return;
    }

    // Confirm deletion
    showConfirmModal(
        'Delete Monster',
        `Are you sure you want to delete "${monsterName}"?`,
        () => {
            const index = monsters.findIndex(m => m.name === monsterName);
            if (index !== -1) {
                monsters.splice(index, 1);
                saveMonsters();
                closeConfirmModal();
                closeModal(); // Close management view
                setTimeout(() => openMonsterManagement(monsterManagementState.currentPage), 300); // Reopen to show updated list
            }
        }
    );
}

/**
 * Calculate ability modifier from score
 * Note: CR_TO_XP is already defined in utils/difficulty-calculator.js
 */
function getModifierText(score) {
    const mod = Math.floor((score - 10) / 2);
    return `(${mod >= 0 ? '+' : ''}${mod})`;
}

/**
 * Update ability modifier display
 */
function updateAbilityModifier(ability) {
    const input = document.getElementById(`form-monster-${ability}`);
    const modDisplay = document.getElementById(`modifier-${ability}`);
    if (input && modDisplay) {
        modDisplay.textContent = getModifierText(parseInt(input.value) || 10);
    }
}

/**
 * Update XP from CR selection
 */
function updateXPFromCR() {
    const crSelect = document.getElementById('form-monster-cr');
    const xpInput = document.getElementById('form-monster-xp');
    if (crSelect && xpInput) {
        xpInput.value = CR_TO_XP[parseFloat(crSelect.value)] || 0;
    }
}

/**
 * Toggle legendary actions section
 */
function toggleLegendaryActions() {
    const checkbox = document.getElementById('form-monster-legendary');
    const section = document.getElementById('legendary-section');
    if (checkbox && section) {
        section.style.display = checkbox.checked ? 'block' : 'none';
    }
}

/**
 * Open monster form for creating or editing a monster
 * @param {Object} monsterData - Existing monster data for editing, null for creation
 * @param {Object} options - Optional configuration (prefillName, isInline, onSuccess)
 */
function openMonsterForm(monsterData = null, options = {}) {
    const isEdit = monsterData !== null;
    const title = isEdit ? 'Edit Monster' : 'Create New Monster';
    const formHTML = buildMonsterForm(monsterData, options);

    openModal(title, formHTML, () => {
        return saveMonsterFromForm(isEdit, monsterData ? monsterData.name : null, options);
    });

    // Initialize dynamic fields after modal is opened
    setTimeout(() => {
        initializeMonsterFormFields(monsterData);
    }, 50);
}

/**
 * Initialize monster form dynamic fields with existing data
 */
function initializeMonsterFormFields(monsterData) {
    if (!monsterData) {
        // For new monsters, add one empty action field
        addAction();
        return;
    }

    // Populate saving throws
    if (monsterData.saving_throws && Object.keys(monsterData.saving_throws).length > 0) {
        Object.entries(monsterData.saving_throws).forEach(([ability, bonus]) => {
            addSavingThrow();
            const fields = document.querySelectorAll('#saving-throws-container .array-field');
            const lastField = fields[fields.length - 1];
            lastField.querySelector('.save-ability').value = ability;
            lastField.querySelector('.save-bonus').value = bonus;
        });
    }

    // Populate skills
    if (monsterData.skills && Object.keys(monsterData.skills).length > 0) {
        Object.entries(monsterData.skills).forEach(([skill, bonus]) => {
            addSkill();
            const fields = document.querySelectorAll('#skills-container .array-field');
            const lastField = fields[fields.length - 1];
            lastField.querySelector('.skill-name').value = skill;
            lastField.querySelector('.skill-bonus').value = bonus;
        });
    }

    // Populate special traits
    if (monsterData.special_traits && monsterData.special_traits.length > 0) {
        monsterData.special_traits.forEach(trait => {
            addTrait();
            const fields = document.querySelectorAll('#traits-container .array-field');
            const lastField = fields[fields.length - 1];
            lastField.querySelector('.trait-name').value = trait.name;
            lastField.querySelector('.trait-description').value = trait.description;
        });
    }

    // Populate actions
    if (monsterData.actions && monsterData.actions.length > 0) {
        monsterData.actions.forEach(action => {
            addAction();
            const fields = document.querySelectorAll('#actions-container .array-field');
            const lastField = fields[fields.length - 1];
            lastField.querySelector('.action-name').value = action.name;
            lastField.querySelector('.action-description').value = action.description;
        });
    } else {
        // Add one empty action field if none exist
        addAction();
    }

    // Populate reactions
    if (monsterData.reactions && monsterData.reactions.length > 0) {
        monsterData.reactions.forEach(reaction => {
            addReaction();
            const fields = document.querySelectorAll('#reactions-container .array-field');
            const lastField = fields[fields.length - 1];
            lastField.querySelector('.reaction-name').value = reaction.name;
            lastField.querySelector('.reaction-description').value = reaction.description;
        });
    }

    // Populate legendary actions
    if (monsterData.legendary_actions && monsterData.legendary_actions.actions) {
        monsterData.legendary_actions.actions.forEach(action => {
            addLegendaryAction();
            const fields = document.querySelectorAll('#legendary-actions-container .array-field');
            const lastField = fields[fields.length - 1];
            lastField.querySelector('.legendary-action-name').value = action.name;
            lastField.querySelector('.legendary-action-description').value = action.description;
        });
    }
}

/**
 * Build monster form HTML
 * @param {Object} monsterData - Existing monster data for editing, null for creation
 * @param {Object} options - Optional configuration (prefillName, isInline)
 */
function buildMonsterForm(monsterData = null, options = {}) {
    const isEdit = monsterData !== null;
    const monster = monsterData || {
        name: options.prefillName || '',
        size: 'Medium',
        type: 'humanoid',
        subtype: null,
        alignment: 'unaligned',
        armor_class: 10,
        hit_points: { average: 10, formula: '2d8' },
        speed: { walk: 30, fly: null, swim: null, climb: null, burrow: null },
        ability_scores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
        saving_throws: {},
        skills: {},
        damage_vulnerabilities: [],
        damage_resistances: [],
        damage_immunities: [],
        condition_immunities: [],
        senses: { passive_perception: 10 },
        languages: [],
        challenge_rating: 1,
        experience_points: 200,
        special_traits: [],
        actions: [{ name: '', description: '' }],
        reactions: [],
        legendary_actions: null
    };

    let formHTML = `
        <!-- Section 1: Basic Information -->
        <div class="form-section">
            <h3>Basic Information</h3>

            <div class="form-group" data-field="name">
                <label for="form-monster-name">Name *</label>
                <input type="text" id="form-monster-name" value="${monster.name}"
                       ${isEdit ? 'readonly' : ''}
                       placeholder="e.g., Goblin">
                <div class="form-error"></div>
            </div>

            <div class="form-row">
                <div class="form-group" data-field="size">
                    <label for="form-monster-size">Size *</label>
                    <select id="form-monster-size">
                        ${['Tiny', 'Small', 'Medium', 'Large', 'Huge', 'Gargantuan']
                            .map(s => `<option value="${s}" ${s === monster.size ? 'selected' : ''}>${s}</option>`)
                            .join('')}
                    </select>
                    <div class="form-error"></div>
                </div>

                <div class="form-group" data-field="type">
                    <label for="form-monster-type">Type *</label>
                    <input type="text" id="form-monster-type" value="${monster.type}"
                           placeholder="e.g., humanoid, beast, dragon">
                    <div class="form-error"></div>
                </div>
            </div>

            <div class="form-group" data-field="subtype">
                <label for="form-monster-subtype">Subtype (optional)</label>
                <input type="text" id="form-monster-subtype" value="${monster.subtype || ''}"
                       placeholder="e.g., goblinoid">
                <div class="form-error"></div>
            </div>

            <div class="form-group" data-field="alignment">
                <label for="form-monster-alignment">Alignment *</label>
                <input type="text" id="form-monster-alignment" value="${monster.alignment}"
                       placeholder="e.g., neutral evil, unaligned">
                <div class="form-error"></div>
            </div>
        </div>

        <!-- Section 2: Combat Statistics -->
        <div class="form-section">
            <h3>Combat Statistics</h3>

            <div class="form-row">
                <div class="form-group" data-field="armor_class">
                    <label for="form-monster-ac">Armor Class *</label>
                    <input type="number" id="form-monster-ac" min="0" max="30"
                           value="${monster.armor_class}">
                    <div class="form-error"></div>
                </div>

                <div class="form-group" data-field="hit_points_average">
                    <label for="form-monster-hp-avg">Hit Points (Avg) *</label>
                    <input type="number" id="form-monster-hp-avg" min="1"
                           value="${monster.hit_points.average}">
                    <div class="form-error"></div>
                </div>

                <div class="form-group" data-field="hit_points_formula">
                    <label for="form-monster-hp-formula">HP Formula *</label>
                    <input type="text" id="form-monster-hp-formula"
                           value="${monster.hit_points.formula}"
                           placeholder="e.g., 2d8 + 2">
                    <div class="form-error"></div>
                </div>
            </div>

            <div class="form-row">
                <div class="form-group" data-field="speed_walk">
                    <label for="form-monster-speed-walk">Walk Speed (ft.) *</label>
                    <input type="number" id="form-monster-speed-walk" min="0"
                           value="${monster.speed.walk || ''}">
                    <div class="form-error"></div>
                </div>

                <div class="form-group" data-field="speed_fly">
                    <label for="form-monster-speed-fly">Fly (optional)</label>
                    <input type="number" id="form-monster-speed-fly" min="0"
                           value="${monster.speed.fly || ''}"
                           placeholder="ft.">
                </div>

                <div class="form-group" data-field="speed_swim">
                    <label for="form-monster-speed-swim">Swim (optional)</label>
                    <input type="number" id="form-monster-speed-swim" min="0"
                           value="${monster.speed.swim || ''}"
                           placeholder="ft.">
                </div>
            </div>

            <div class="form-row">
                <div class="form-group" data-field="speed_climb">
                    <label for="form-monster-speed-climb">Climb (optional)</label>
                    <input type="number" id="form-monster-speed-climb" min="0"
                           value="${monster.speed.climb || ''}"
                           placeholder="ft.">
                </div>

                <div class="form-group" data-field="speed_burrow">
                    <label for="form-monster-speed-burrow">Burrow (optional)</label>
                    <input type="number" id="form-monster-speed-burrow" min="0"
                           value="${monster.speed.burrow || ''}"
                           placeholder="ft.">
                </div>
            </div>
        </div>

        <!-- Section 3: Ability Scores -->
        <div class="form-section">
            <h3>Ability Scores</h3>
            <div class="ability-scores-grid">
                ${['str', 'dex', 'con', 'int', 'wis', 'cha'].map(ability => `
                    <div class="form-group" data-field="ability_${ability}">
                        <label for="form-monster-${ability}">${ability.toUpperCase()} *</label>
                        <input type="number" id="form-monster-${ability}"
                               class="ability-score-input" data-ability="${ability}"
                               min="1" max="30" value="${monster.ability_scores[ability]}"
                               onchange="updateAbilityModifier('${ability}')">
                        <div class="ability-modifier" id="modifier-${ability}">
                            ${getModifierText(monster.ability_scores[ability])}
                        </div>
                        <div class="form-error"></div>
                    </div>
                `).join('')}
            </div>
        </div>

        <!-- Section 4: Skills & Saving Throws -->
        <div class="form-section">
            <h3>Skills & Saving Throws (optional)</h3>

            <div class="form-subsection">
                <h4>Saving Throws</h4>
                <div id="saving-throws-container">
                    <!-- Dynamic saving throws will be added here -->
                </div>
                <button type="button" class="btn-add" onclick="addSavingThrow()">+ Add Saving Throw</button>
            </div>

            <div class="form-subsection">
                <h4>Skills</h4>
                <div id="skills-container">
                    <!-- Dynamic skills will be added here -->
                </div>
                <button type="button" class="btn-add" onclick="addSkill()">+ Add Skill</button>
            </div>
        </div>

        <!-- Section 5: Resistances & Immunities -->
        <div class="form-section">
            <h3>Resistances & Immunities (optional)</h3>

            <div class="form-group" data-field="damage_vulnerabilities">
                <label for="form-monster-vuln">Damage Vulnerabilities</label>
                <input type="text" id="form-monster-vuln"
                       value="${(monster.damage_vulnerabilities || []).join(', ')}"
                       placeholder="e.g., fire, cold">
                <div class="form-help">Comma-separated</div>
            </div>

            <div class="form-group" data-field="damage_resistances">
                <label for="form-monster-resist">Damage Resistances</label>
                <input type="text" id="form-monster-resist"
                       value="${(monster.damage_resistances || []).join(', ')}"
                       placeholder="e.g., bludgeoning, piercing">
                <div class="form-help">Comma-separated</div>
            </div>

            <div class="form-group" data-field="damage_immunities">
                <label for="form-monster-dmg-immune">Damage Immunities</label>
                <input type="text" id="form-monster-dmg-immune"
                       value="${(monster.damage_immunities || []).join(', ')}"
                       placeholder="e.g., poison, fire">
                <div class="form-help">Comma-separated</div>
            </div>

            <div class="form-group" data-field="condition_immunities">
                <label for="form-monster-cond-immune">Condition Immunities</label>
                <input type="text" id="form-monster-cond-immune"
                       value="${(monster.condition_immunities || []).join(', ')}"
                       placeholder="e.g., charmed, frightened">
                <div class="form-help">Comma-separated</div>
            </div>
        </div>

        <!-- Section 6: Senses & Languages -->
        <div class="form-section">
            <h3>Senses & Languages</h3>

            <div class="form-row">
                <div class="form-group" data-field="senses_darkvision">
                    <label for="form-monster-darkvision">Darkvision (ft.)</label>
                    <input type="number" id="form-monster-darkvision" min="0"
                           value="${monster.senses.darkvision || ''}"
                           placeholder="e.g., 60">
                </div>

                <div class="form-group" data-field="senses_blindsight">
                    <label for="form-monster-blindsight">Blindsight (ft.)</label>
                    <input type="number" id="form-monster-blindsight" min="0"
                           value="${monster.senses.blindsight || ''}"
                           placeholder="e.g., 30">
                </div>

                <div class="form-group" data-field="senses_tremorsense">
                    <label for="form-monster-tremorsense">Tremorsense (ft.)</label>
                    <input type="number" id="form-monster-tremorsense" min="0"
                           value="${monster.senses.tremorsense || ''}"
                           placeholder="e.g., 60">
                </div>
            </div>

            <div class="form-row">
                <div class="form-group" data-field="senses_truesight">
                    <label for="form-monster-truesight">Truesight (ft.)</label>
                    <input type="number" id="form-monster-truesight" min="0"
                           value="${monster.senses.truesight || ''}"
                           placeholder="e.g., 120">
                </div>

                <div class="form-group" data-field="senses_passive_perception">
                    <label for="form-monster-passive">Passive Perception *</label>
                    <input type="number" id="form-monster-passive" min="0" max="30"
                           value="${monster.senses.passive_perception}">
                    <div class="form-error"></div>
                </div>
            </div>

            <div class="form-group" data-field="languages">
                <label for="form-monster-languages">Languages</label>
                <input type="text" id="form-monster-languages"
                       value="${(monster.languages || []).join(', ')}"
                       placeholder="e.g., Common, Goblin">
                <div class="form-help">Comma-separated, or use '—' for none</div>
            </div>
        </div>

        <!-- Section 7: Challenge Rating -->
        <div class="form-section">
            <h3>Challenge Rating</h3>

            <div class="form-row">
                <div class="form-group" data-field="challenge_rating">
                    <label for="form-monster-cr">Challenge Rating *</label>
                    <select id="form-monster-cr" onchange="updateXPFromCR()">
                        ${[0, 0.125, 0.25, 0.5, ...Array.from({length: 30}, (_, i) => i + 1)]
                            .map(cr => `<option value="${cr}" ${cr === monster.challenge_rating ? 'selected' : ''}>${cr}</option>`)
                            .join('')}
                    </select>
                    <div class="form-error"></div>
                </div>

                <div class="form-group" data-field="experience_points">
                    <label for="form-monster-xp">Experience Points *</label>
                    <input type="number" id="form-monster-xp" min="0"
                           value="${monster.experience_points}">
                    <div class="form-help">Auto-filled from CR</div>
                    <div class="form-error"></div>
                </div>
            </div>
        </div>

        <!-- Section 8: Special Traits -->
        <div class="form-section">
            <h3>Special Traits (optional)</h3>
            <div id="traits-container">
                <!-- Dynamic traits will be added here -->
            </div>
            <button type="button" class="btn-add" onclick="addTrait()">+ Add Trait</button>
        </div>

        <!-- Section 9: Actions -->
        <div class="form-section">
            <h3>Actions (at least 1 required)</h3>
            <div id="actions-container">
                <!-- Dynamic actions will be added here -->
            </div>
            <button type="button" class="btn-add" onclick="addAction()">+ Add Action</button>
        </div>

        <!-- Section 10: Reactions -->
        <div class="form-section">
            <h3>Reactions (optional)</h3>
            <div id="reactions-container">
                <!-- Dynamic reactions will be added here -->
            </div>
            <button type="button" class="btn-add" onclick="addReaction()">+ Add Reaction</button>
        </div>

        <!-- Section 11: Legendary Actions -->
        <div class="form-section">
            <div class="form-group">
                <label>
                    <input type="checkbox" id="form-monster-legendary"
                           onchange="toggleLegendaryActions()"
                           ${monster.legendary_actions ? 'checked' : ''}>
                    Has Legendary Actions
                </label>
            </div>

            <div id="legendary-section" style="display: ${monster.legendary_actions ? 'block' : 'none'};">
                <div class="form-group" data-field="legendary_description">
                    <label for="form-monster-legendary-desc">Legendary Actions Description</label>
                    <textarea id="form-monster-legendary-desc" rows="3"
                              placeholder="e.g., The dragon can take 3 legendary actions...">${monster.legendary_actions?.description || ''}</textarea>
                    <div class="form-error"></div>
                </div>

                <div id="legendary-actions-container">
                    <!-- Dynamic legendary actions will be added here -->
                </div>
                <button type="button" class="btn-add" onclick="addLegendaryAction()">+ Add Legendary Action</button>
            </div>
        </div>
    `;

    return formHTML;
}

/**
 * Add saving throw field
 */
function addSavingThrow() {
    const container = document.getElementById('saving-throws-container');
    const index = container.children.length;

    const fieldHTML = `
        <div class="array-field" data-index="${index}">
            <div class="form-row">
                <div class="form-group">
                    <label>Ability</label>
                    <select class="save-ability">
                        <option value="str">STR</option>
                        <option value="dex">DEX</option>
                        <option value="con">CON</option>
                        <option value="int">INT</option>
                        <option value="wis">WIS</option>
                        <option value="cha">CHA</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Bonus</label>
                    <input type="number" class="save-bonus" placeholder="e.g., 4">
                </div>
                <button type="button" class="btn-remove" onclick="removeSavingThrow(${index})">Remove</button>
            </div>
        </div>
    `;

    container.insertAdjacentHTML('beforeend', fieldHTML);
}

/**
 * Remove saving throw field
 */
function removeSavingThrow(index) {
    const field = document.querySelector(`#saving-throws-container .array-field[data-index="${index}"]`);
    if (field) {
        field.remove();
    }
}

/**
 * Add skill field
 */
function addSkill() {
    const container = document.getElementById('skills-container');
    const index = container.children.length;

    const fieldHTML = `
        <div class="array-field" data-index="${index}">
            <div class="form-row">
                <div class="form-group">
                    <label>Skill Name</label>
                    <input type="text" class="skill-name" placeholder="e.g., perception, stealth">
                </div>
                <div class="form-group">
                    <label>Bonus</label>
                    <input type="number" class="skill-bonus" placeholder="e.g., 3">
                </div>
                <button type="button" class="btn-remove" onclick="removeSkill(${index})">Remove</button>
            </div>
        </div>
    `;

    container.insertAdjacentHTML('beforeend', fieldHTML);
}

/**
 * Remove skill field
 */
function removeSkill(index) {
    const field = document.querySelector(`#skills-container .array-field[data-index="${index}"]`);
    if (field) {
        field.remove();
    }
}

/**
 * Add trait field
 */
function addTrait() {
    const container = document.getElementById('traits-container');
    const index = container.children.length;

    const fieldHTML = `
        <div class="array-field" data-index="${index}">
            <div class="form-group">
                <label>Trait Name</label>
                <input type="text" class="trait-name" placeholder="e.g., Pack Tactics">
            </div>
            <div class="form-group">
                <label>Description</label>
                <textarea class="trait-description" rows="3" placeholder="Describe the trait..."></textarea>
            </div>
            <button type="button" class="btn-remove" onclick="removeTrait(${index})">Remove</button>
        </div>
    `;

    container.insertAdjacentHTML('beforeend', fieldHTML);
}

/**
 * Remove trait field
 */
function removeTrait(index) {
    const field = document.querySelector(`#traits-container .array-field[data-index="${index}"]`);
    if (field) {
        field.remove();
    }
}

/**
 * Add action field
 */
function addAction() {
    const container = document.getElementById('actions-container');
    const index = container.children.length;

    const fieldHTML = `
        <div class="array-field" data-index="${index}">
            <div class="form-group">
                <label>Action Name</label>
                <input type="text" class="action-name" placeholder="e.g., Bite, Multiattack">
            </div>
            <div class="form-group">
                <label>Description</label>
                <textarea class="action-description" rows="3" placeholder="Describe the action..."></textarea>
            </div>
            <button type="button" class="btn-remove" onclick="removeAction(${index})">Remove</button>
        </div>
    `;

    container.insertAdjacentHTML('beforeend', fieldHTML);
}

/**
 * Remove action field
 */
function removeAction(index) {
    const field = document.querySelector(`#actions-container .array-field[data-index="${index}"]`);
    if (field) {
        field.remove();
    }
}

/**
 * Add reaction field
 */
function addReaction() {
    const container = document.getElementById('reactions-container');
    const index = container.children.length;

    const fieldHTML = `
        <div class="array-field" data-index="${index}">
            <div class="form-group">
                <label>Reaction Name</label>
                <input type="text" class="reaction-name" placeholder="e.g., Parry">
            </div>
            <div class="form-group">
                <label>Description</label>
                <textarea class="reaction-description" rows="3" placeholder="Describe the reaction..."></textarea>
            </div>
            <button type="button" class="btn-remove" onclick="removeReaction(${index})">Remove</button>
        </div>
    `;

    container.insertAdjacentHTML('beforeend', fieldHTML);
}

/**
 * Remove reaction field
 */
function removeReaction(index) {
    const field = document.querySelector(`#reactions-container .array-field[data-index="${index}"]`);
    if (field) {
        field.remove();
    }
}

/**
 * Add legendary action field
 */
function addLegendaryAction() {
    const container = document.getElementById('legendary-actions-container');
    const index = container.children.length;

    const fieldHTML = `
        <div class="array-field" data-index="${index}">
            <div class="form-group">
                <label>Action Name</label>
                <input type="text" class="legendary-action-name" placeholder="e.g., Wing Attack">
            </div>
            <div class="form-group">
                <label>Description</label>
                <textarea class="legendary-action-description" rows="3" placeholder="Describe the legendary action..."></textarea>
            </div>
            <button type="button" class="btn-remove" onclick="removeLegendaryAction(${index})">Remove</button>
        </div>
    `;

    container.insertAdjacentHTML('beforeend', fieldHTML);
}

/**
 * Remove legendary action field
 */
function removeLegendaryAction(index) {
    const field = document.querySelector(`#legendary-actions-container .array-field[data-index="${index}"]`);
    if (field) {
        field.remove();
    }
}

/**
 * Validate monster data
 * @param {Object} monsterData - Monster data to validate
 * @param {boolean} isEdit - Whether this is an edit operation
 * @returns {Object} - Error object with field names as keys
 */
function validateMonster(monsterData, isEdit = false) {
    const errors = {};

    // Name validation
    if (!monsterData.name || monsterData.name.trim() === '') {
        errors.name = 'Name is required';
    } else if (!isEdit && monsters.find(m => m.name === monsterData.name)) {
        errors.name = 'Monster name already exists';
    }

    // Size validation
    const validSizes = ['Tiny', 'Small', 'Medium', 'Large', 'Huge', 'Gargantuan'];
    if (!validSizes.includes(monsterData.size)) {
        errors.size = 'Valid size is required';
    }

    // Type validation
    if (!monsterData.type || monsterData.type.trim() === '') {
        errors.type = 'Type is required';
    }

    // Alignment validation
    if (!monsterData.alignment || monsterData.alignment.trim() === '') {
        errors.alignment = 'Alignment is required';
    }

    // AC validation
    if (monsterData.armor_class === undefined || monsterData.armor_class < 0 || monsterData.armor_class > 30) {
        errors.armor_class = 'Armor class must be between 0 and 30';
    }

    // HP validation
    if (!monsterData.hit_points.average || monsterData.hit_points.average < 1) {
        errors.hit_points_average = 'Hit points must be at least 1';
    }
    if (!monsterData.hit_points.formula || monsterData.hit_points.formula.trim() === '') {
        errors.hit_points_formula = 'HP formula is required (e.g., 2d8 + 2)';
    }

    // Speed validation
    if (!monsterData.speed.walk || monsterData.speed.walk < 0) {
        errors.speed_walk = 'Walk speed is required and must be positive';
    }

    // Ability scores validation
    ['str', 'dex', 'con', 'int', 'wis', 'cha'].forEach(ability => {
        const score = monsterData.ability_scores[ability];
        if (score === undefined || score < 1 || score > 30) {
            errors[`ability_${ability}`] = `${ability.toUpperCase()} must be between 1 and 30`;
        }
    });

    // Passive perception validation
    if (monsterData.senses.passive_perception === undefined || monsterData.senses.passive_perception < 0) {
        errors.senses_passive_perception = 'Passive perception is required';
    }

    // CR validation
    const validCRs = [0, 0.125, 0.25, 0.5, ...Array.from({length: 30}, (_, i) => i + 1)];
    if (!validCRs.includes(monsterData.challenge_rating)) {
        errors.challenge_rating = 'Valid challenge rating is required';
    }

    // XP validation
    if (monsterData.experience_points === undefined || monsterData.experience_points < 0) {
        errors.experience_points = 'Experience points must be 0 or positive';
    }

    // Actions validation
    if (!monsterData.actions || monsterData.actions.length === 0) {
        errors.actions = 'At least one action is required';
    } else {
        let hasValidAction = false;
        monsterData.actions.forEach((action, index) => {
            if (action.name && action.name.trim() !== '' && action.description && action.description.trim() !== '') {
                hasValidAction = true;
            }
        });
        if (!hasValidAction) {
            errors.actions = 'At least one action with name and description is required';
        }
    }

    return errors;
}

/**
 * Save monster from form
 * @param {boolean} isEdit - Whether this is an edit operation
 * @param {string} originalName - Original monster name for edits
 * @param {Object} options - Optional configuration (isInline, onSuccess)
 */
function saveMonsterFromForm(isEdit, originalName, options = {}) {
    // 1. COLLECT ALL FORM DATA
    const nameElement = document.getElementById('form-monster-name');
    const sizeElement = document.getElementById('form-monster-size');
    const typeElement = document.getElementById('form-monster-type');
    const subtypeElement = document.getElementById('form-monster-subtype');
    const alignmentElement = document.getElementById('form-monster-alignment');
    const acElement = document.getElementById('form-monster-ac');
    const hpAvgElement = document.getElementById('form-monster-hp-avg');
    const hpFormulaElement = document.getElementById('form-monster-hp-formula');
    const speedWalkElement = document.getElementById('form-monster-speed-walk');
    const speedFlyElement = document.getElementById('form-monster-speed-fly');
    const speedSwimElement = document.getElementById('form-monster-speed-swim');
    const speedClimbElement = document.getElementById('form-monster-speed-climb');
    const speedBurrowElement = document.getElementById('form-monster-speed-burrow');
    const vulnElement = document.getElementById('form-monster-vuln');
    const resistElement = document.getElementById('form-monster-resist');
    const dmgImmuneElement = document.getElementById('form-monster-dmg-immune');
    const condImmuneElement = document.getElementById('form-monster-cond-immune');
    const darkvisionElement = document.getElementById('form-monster-darkvision');
    const blindsightElement = document.getElementById('form-monster-blindsight');
    const tremorsenseElement = document.getElementById('form-monster-tremorsense');
    const truesightElement = document.getElementById('form-monster-truesight');
    const passiveElement = document.getElementById('form-monster-passive');
    const languagesElement = document.getElementById('form-monster-languages');
    const crElement = document.getElementById('form-monster-cr');
    const xpElement = document.getElementById('form-monster-xp');
    const legendaryCheckbox = document.getElementById('form-monster-legendary');
    const legendaryDescElement = document.getElementById('form-monster-legendary-desc');

    // Check all required elements exist
    if (!nameElement || !sizeElement || !typeElement || !alignmentElement || !acElement ||
        !hpAvgElement || !hpFormulaElement || !speedWalkElement || !passiveElement ||
        !crElement || !xpElement) {
        alert('Error: Form elements not found.');
        return false;
    }

    // 2. PARSE DATA
    const monsterData = {
        name: (nameElement.value || '').trim(),
        size: sizeElement.value,
        type: (typeElement.value || '').trim(),
        subtype: (subtypeElement.value || '').trim() || null,
        alignment: (alignmentElement.value || '').trim(),
        armor_class: parseInt(acElement.value),
        hit_points: {
            average: parseInt(hpAvgElement.value),
            formula: (hpFormulaElement.value || '').trim()
        },
        speed: {
            walk: parseInt(speedWalkElement.value) || null,
            fly: parseInt(speedFlyElement.value) || null,
            swim: parseInt(speedSwimElement.value) || null,
            climb: parseInt(speedClimbElement.value) || null,
            burrow: parseInt(speedBurrowElement.value) || null
        },
        ability_scores: {
            str: parseInt(document.getElementById('form-monster-str').value),
            dex: parseInt(document.getElementById('form-monster-dex').value),
            con: parseInt(document.getElementById('form-monster-con').value),
            int: parseInt(document.getElementById('form-monster-int').value),
            wis: parseInt(document.getElementById('form-monster-wis').value),
            cha: parseInt(document.getElementById('form-monster-cha').value)
        },
        saving_throws: {},
        skills: {},
        damage_vulnerabilities: (vulnElement.value || '').split(',').map(v => v.trim()).filter(v => v !== ''),
        damage_resistances: (resistElement.value || '').split(',').map(r => r.trim()).filter(r => r !== ''),
        damage_immunities: (dmgImmuneElement.value || '').split(',').map(d => d.trim()).filter(d => d !== ''),
        condition_immunities: (condImmuneElement.value || '').split(',').map(c => c.trim()).filter(c => c !== ''),
        senses: {
            darkvision: parseInt(darkvisionElement.value) || null,
            blindsight: parseInt(blindsightElement.value) || null,
            tremorsense: parseInt(tremorsenseElement.value) || null,
            truesight: parseInt(truesightElement.value) || null,
            passive_perception: parseInt(passiveElement.value)
        },
        languages: (languagesElement.value || '').split(',').map(l => l.trim()).filter(l => l !== ''),
        challenge_rating: parseFloat(crElement.value),
        experience_points: parseInt(xpElement.value),
        special_traits: [],
        actions: [],
        reactions: [],
        legendary_actions: null
    };

    // Collect saving throws
    const saveFields = document.querySelectorAll('#saving-throws-container .array-field');
    saveFields.forEach(field => {
        const ability = field.querySelector('.save-ability').value;
        const bonus = parseInt(field.querySelector('.save-bonus').value);
        if (ability && !isNaN(bonus)) {
            monsterData.saving_throws[ability] = bonus;
        }
    });

    // Collect skills
    const skillFields = document.querySelectorAll('#skills-container .array-field');
    skillFields.forEach(field => {
        const skillName = field.querySelector('.skill-name').value.trim();
        const bonus = parseInt(field.querySelector('.skill-bonus').value);
        if (skillName && !isNaN(bonus)) {
            monsterData.skills[skillName] = bonus;
        }
    });

    // Collect special traits
    const traitFields = document.querySelectorAll('#traits-container .array-field');
    traitFields.forEach(field => {
        const name = field.querySelector('.trait-name').value.trim();
        const description = field.querySelector('.trait-description').value.trim();
        if (name && description) {
            monsterData.special_traits.push({ name, description });
        }
    });

    // Collect actions
    const actionFields = document.querySelectorAll('#actions-container .array-field');
    actionFields.forEach(field => {
        const name = field.querySelector('.action-name').value.trim();
        const description = field.querySelector('.action-description').value.trim();
        if (name && description) {
            monsterData.actions.push({ name, description });
        }
    });

    // Collect reactions
    const reactionFields = document.querySelectorAll('#reactions-container .array-field');
    reactionFields.forEach(field => {
        const name = field.querySelector('.reaction-name').value.trim();
        const description = field.querySelector('.reaction-description').value.trim();
        if (name && description) {
            monsterData.reactions.push({ name, description });
        }
    });

    // Collect legendary actions
    if (legendaryCheckbox && legendaryCheckbox.checked) {
        const legendaryActions = [];
        const legendaryFields = document.querySelectorAll('#legendary-actions-container .array-field');
        legendaryFields.forEach(field => {
            const name = field.querySelector('.legendary-action-name').value.trim();
            const description = field.querySelector('.legendary-action-description').value.trim();
            if (name && description) {
                legendaryActions.push({ name, description });
            }
        });

        if (legendaryActions.length > 0) {
            monsterData.legendary_actions = {
                description: (legendaryDescElement.value || '').trim(),
                actions: legendaryActions
            };
        }
    }

    // 3. VALIDATE
    const errors = validateMonster(monsterData, isEdit);
    if (displayFormErrors(errors)) {
        return false; // Don't close modal
    }

    // 4. SAVE TO ARRAY
    if (isEdit) {
        const index = monsters.findIndex(m => m.name === originalName);
        if (index !== -1) {
            monsters[index] = monsterData;
        }
    } else {
        monsters.push(monsterData);
    }

    // 5. PERSIST TO LOCALSTORAGE
    saveMonsters();

    // 6. HANDLE INLINE FLOW (if called from encounter form)
    if (options.isInline && options.onSuccess) {
        options.onSuccess(monsterData.name); // Callback to populate encounter form field
    }

    // 7. NOTIFY
    alert(isEdit ? 'Monster updated successfully!' : 'Monster created successfully!');

    // 8. RETURN TRUE to close modal
    return true;
}

/**
 * Filter encounter table based on search
 */
function filterEncounterTable() {
    const searchTerm = document.getElementById('encounter-search').value.toLowerCase();
    const rows = document.querySelectorAll('#encounter-table-body tr');

    rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(searchTerm) ? '' : 'none';
    });
}

/**
 * Edit an encounter
 */
function editEncounter(encounterId) {
    const encounter = encounters.find(e => e.id === encounterId);
    if (encounter) {
        closeModal(); // Close management view
        setTimeout(() => openEncounterForm(encounter), 300);
    }
}

/**
 * Edit the currently displayed encounter
 */
function editCurrentEncounter() {
    if (!currentEncounter) return;

    // Find the full encounter data by name
    const encounter = encounters.find(e => e.name === currentEncounter.name);
    if (encounter) {
        openEncounterForm(encounter);
    }
}

/**
 * Delete an encounter
 */
function deleteEncounter(encounterId) {
    const encounter = encounters.find(e => e.id === encounterId);
    if (!encounter) return;

    openConfirmModal(
        'Delete Encounter',
        `Are you sure you want to delete "${encounter.name}"? This action cannot be undone.`,
        () => {
            const index = encounters.findIndex(e => e.id === encounterId);
            if (index !== -1) {
                encounters.splice(index, 1);
                saveEncounters();

                // Refresh the table
                closeModal();
                setTimeout(() => openEncounterManagement(), 300);
            }
        }
    );
}

// ============================================================================
// IMPORT/EXPORT
// ============================================================================

/**
 * Open import/export interface
 */
function openImportExport() {
    const html = `
        <div class="import-export-container">
            <div class="import-export-section">
                <h3>Export Data</h3>
                <p>Download your current regions and encounters as a JSON file.</p>
                <button class="btn btn-primary" onclick="exportData()">Download JSON</button>
            </div>

            <div class="import-export-section">
                <h3>Import Data</h3>
                <p>Upload a JSON file to import regions and encounters.</p>
                <div class="file-input-wrapper">
                    <div class="file-input-label">Choose File</div>
                    <input type="file" id="import-file" accept=".json" onchange="handleImportFile()">
                </div>
                <div id="import-filename" style="margin-top: 10px; color: #666;"></div>
                <div style="margin-top: 15px;">
                    <label style="display: flex; align-items: center; gap: 10px;">
                        <input type="radio" name="import-mode" value="merge" checked>
                        <span>Merge (add new items, update existing by ID)</span>
                    </label>
                    <label style="display: flex; align-items: center; gap: 10px; margin-top: 8px;">
                        <input type="radio" name="import-mode" value="replace">
                        <span>Replace (delete all existing data first)</span>
                    </label>
                </div>
                <button class="btn btn-primary" id="import-btn" onclick="executeImport()" disabled style="margin-top: 15px;">Import Data</button>
                <div id="import-status" class="status-message"></div>
            </div>
        </div>
    `;

    openModal('Import / Export Data', html, null);
}

let importFileData = null;

/**
 * Handle file selection
 */
function handleImportFile() {
    const fileInput = document.getElementById('import-file');
    const fileNameDisplay = document.getElementById('import-filename');
    const importBtn = document.getElementById('import-btn');
    const statusMsg = document.getElementById('import-status');

    if (fileInput.files.length === 0) {
        return;
    }

    const file = fileInput.files[0];
    fileNameDisplay.textContent = `Selected: ${file.name}`;

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            importFileData = JSON.parse(e.target.result);

            // Basic validation
            if (!importFileData.regions || !importFileData.encounters) {
                throw new Error('Invalid file format: must contain "regions" and "encounters" arrays');
            }

            importBtn.disabled = false;
            statusMsg.textContent = `File loaded successfully: ${importFileData.regions.length} regions, ${importFileData.encounters.length} encounters`;
            statusMsg.className = 'status-message success active';
        } catch (error) {
            importFileData = null;
            importBtn.disabled = true;
            statusMsg.textContent = `Error reading file: ${error.message}`;
            statusMsg.className = 'status-message error active';
        }
    };

    reader.readAsText(file);
}

/**
 * Execute the import
 */
function executeImport() {
    if (!importFileData) return;

    const mode = document.querySelector('input[name="import-mode"]:checked').value;
    const statusMsg = document.getElementById('import-status');

    try {
        if (mode === 'replace') {
            // Replace mode - clear everything
            if (!confirm('This will DELETE ALL existing data and replace it with the imported data. Are you sure?')) {
                return;
            }
            regions = importFileData.regions || [];
            encounters = importFileData.encounters || [];
            monsters = importFileData.monsters || [];
        } else {
            // Merge mode - add new, update existing
            if (importFileData.regions) {
                importFileData.regions.forEach(importedRegion => {
                    const existingIndex = regions.findIndex(r => r.id === importedRegion.id);
                    if (existingIndex !== -1) {
                        regions[existingIndex] = importedRegion;
                    } else {
                        regions.push(importedRegion);
                    }
                });
            }

            if (importFileData.encounters) {
                importFileData.encounters.forEach(importedEncounter => {
                    const existingIndex = encounters.findIndex(e => e.id === importedEncounter.id);
                    if (existingIndex !== -1) {
                        encounters[existingIndex] = importedEncounter;
                    } else {
                        encounters.push(importedEncounter);
                    }
                });
            }

            if (importFileData.monsters) {
                importFileData.monsters.forEach(importedMonster => {
                    const existingIndex = monsters.findIndex(m => m.name === importedMonster.name);
                    if (existingIndex !== -1) {
                        monsters[existingIndex] = importedMonster;
                    } else {
                        monsters.push(importedMonster);
                    }
                });
            }
        }

        // Save to localStorage
        saveRegions();
        saveEncounters();
        saveMonsters();

        // Refresh UI
        populateRegionSelect();

        statusMsg.textContent = `Import successful! ${regions.length} regions, ${encounters.length} encounters, and ${monsters.length} monsters now in database.`;
        statusMsg.className = 'status-message success active';

        // Reset file input
        importFileData = null;
        document.getElementById('import-btn').disabled = true;

    } catch (error) {
        statusMsg.textContent = `Import failed: ${error.message}`;
        statusMsg.className = 'status-message error active';
    }
}

/**
 * Export data to JSON file
 */
function exportData() {
    const exportData = {
        version: '1.1',
        exportDate: new Date().toISOString(),
        regions: regions,
        encounters: encounters,
        monsters: monsters
    };

    const dataStr = JSON.stringify(exportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);

    const link = document.createElement('a');
    link.href = url;

    const today = new Date().toISOString().split('T')[0];
    link.download = `dnd-encounters-${today}.json`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    alert('Data exported successfully!');
}
