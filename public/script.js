// Клієнтська частина вигляду: лише надсилає запити й показує відповіді сервера.
// Дані тут не перевіряються: правила перевіряє модель на сервері.
// Кольори, шрифти й розміри задає style.css, сценарій лише перемикає класи.
const API = '/api/fooddelivery';

const tableBody = document.getElementById('items');
const orderIdText = document.getElementById('order-id');
const form = document.getElementById('item-form');
const formTitle = document.getElementById('form-title');
const dishNameInput = document.getElementById('dish-name');
const quantityInput = document.getElementById('quantity');
const unitPriceInput = document.getElementById('unit-price');
const submitButton = document.getElementById('submit-button');
const cancelButton = document.getElementById('cancel-button');
const messageBox = document.getElementById('message');

let lastItems = [];
let editingId = null; // назва страви позиції, яку виправляють

// Читання списку з сервера
async function loadItems() {
    const response = await fetch(API);
    const data = await response.json();
    if (!response.ok) {
        showMessage(response.status, data.message, false);
        return;
    }
    orderIdText.textContent = data.orderId;
    lastItems = data.items;
    renderItems();
}

function renderItems() {
    tableBody.replaceChildren();
    if (lastItems.length === 0) {
        const cell = tableBody.insertRow().insertCell();
        cell.colSpan = 4;
        cell.className = 'empty';
        cell.textContent = 'Кошик порожній. Додайте першу страву через форму нижче.';
        return;
    }
    for (const item of lastItems) {
        const row = tableBody.insertRow();
        if (item.dishName === editingId) {
            row.className = 'editing';
        }
        addCell(row, item.dishName);
        addCell(row, String(item.quantity), 'number');
        addCell(row, item.unitPrice.toFixed(2), 'number');
        const actions = row.insertCell();
        actions.className = 'actions';
        actions.append(
            makeButton('Змінити', 'button button-edit', () => startEditing(item)),
            makeButton('Видалити', 'button button-delete', () => deleteItem(item.dishName)));
    }
}

function addCell(row, text, className) {
    const cell = row.insertCell();
    cell.textContent = text;
    if (className) {
        cell.className = className;
    }
}

function makeButton(text, className, onClick) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.textContent = text;
    button.addEventListener('click', onClick);
    return button;
}

function startEditing(item) {
    editingId = item.dishName;
    dishNameInput.value = item.dishName;
    quantityInput.value = item.quantity;
    unitPriceInput.value = item.unitPrice;
    formTitle.textContent = 'Зміна позиції «' + item.dishName + '»';
    submitButton.textContent = 'Зберегти';
    cancelButton.hidden = false;
    renderItems();
}

function stopEditing() {
    editingId = null;
    form.reset();
    formTitle.textContent = 'Нова позиція';
    submitButton.textContent = 'Додати';
    cancelButton.hidden = true;
}

// Порожнє поле надсилається як null: що з ним робити, вирішує сервер
function toNumber(value) {
    return value === '' ? null : Number(value);
}

// Додавання (POST) або виправлення (PUT) позиції
form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const body = {
        dishName: dishNameInput.value,
        quantity: toNumber(quantityInput.value),
        unitPrice: toNumber(unitPriceInput.value)
    };
    const editing = editingId !== null;
    const url = editing ? API + '/' + encodeURIComponent(editingId) : API;
    const response = await fetch(url, {
        method: editing ? 'PUT' : 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(body)
    });
    if (await showResponse(response)) {
        stopEditing();
    }
    await loadItems();
});

// Видалення (DELETE) позиції
async function deleteItem(dishName) {
    const response = await fetch(API + '/' + encodeURIComponent(dishName), {method: 'DELETE'});
    if (await showResponse(response) && editingId === dishName) {
        stopEditing();
    }
    await loadItems();
}

async function showResponse(response) {
    const data = await response.json();
    showMessage(response.status, data.message, response.ok);
    return response.ok;
}

function showMessage(status, text, ok) {
    const code = document.createElement('span');
    code.className = 'status-code';
    code.textContent = 'HTTP ' + status;
    messageBox.replaceChildren(code, document.createTextNode(text));
    messageBox.className = ok ? 'message success' : 'message failure';
}

cancelButton.addEventListener('click', () => {
    stopEditing();
    renderItems();
});

loadItems();
