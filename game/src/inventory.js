// inventory.js — the bottom bar: what the player has found, and what it is.
export function createInventory() {
  return { items: [] };
}

export function addItem(inventory, item) {
  if (!hasItem(inventory, item.id)) inventory.items.push(item);
}

export function hasItem(inventory, id) {
  return inventory.items.some((item) => item.id === id);
}

export function renderInventory(inventory, container) {
  container.textContent = '';
  if (inventory.items.length === 0) {
    const empty = document.createElement('span');
    empty.className = 'inv-empty';
    empty.textContent = '（還沒有東西）';
    container.appendChild(empty);
    return;
  }
  for (const item of inventory.items) {
    const chip = document.createElement('button');
    chip.className = 'inv-item';
    chip.textContent = item.name;
    chip.dataset.itemId = item.id;
    chip.title = item.desc;
    container.appendChild(chip);
  }
}
