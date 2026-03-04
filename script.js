let equipmentList = [];
let editIndex = null;
let chart;

// ================= INIT =================
document.addEventListener("DOMContentLoaded", function () {

    const saved = localStorage.getItem("equipmentList");
    if (saved) equipmentList = JSON.parse(saved);

    const ctx = document.getElementById('consumptionChart').getContext('2d');

    chart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: [],
            datasets: [{
                label: 'Consumo (kWh)',
                data: []
            }]
        },
        options: { responsive: true }
    });

    render();
});

// ================= CALC =================
function calculate(item) {
    const consumption = (item.power / 1000) * item.hours * item.days * item.quantity;
    const cost = consumption * item.price;
    return { consumption, cost };
}

// ================= ADD / UPDATE =================
function addOrUpdate() {

    const item = {
        name: document.getElementById('name').value,
        quantity: parseFloat(document.getElementById('quantity').value),
        power: parseFloat(document.getElementById('power').value),
        hours: parseFloat(document.getElementById('hours').value),
        days: parseFloat(document.getElementById('days').value),
        price: parseFloat(document.getElementById('price').value)
    };

    if (!item.name || !item.power || !item.hours) {
        alert("Preencha os campos obrigatórios.");
        return;
    }

    if (editIndex === null) {
        equipmentList.push(item);
    } else {
        equipmentList[editIndex] = item;
        editIndex = null;
    }

    clearForm();
    render();
}

// ================= RENDER =================
function render() {

    const tbody = document.getElementById('tableBody');
    tbody.innerHTML = '';

    let totalConsumption = 0;
    let totalCost = 0;

    equipmentList.forEach((item, index) => {

        const result = calculate(item);

        totalConsumption += result.consumption;
        totalCost += result.cost;

        tbody.innerHTML += `
        <tr>
            <td>${item.name}</td>
            <td>${item.quantity}</td>
            <td>${result.consumption.toFixed(2)}</td>
            <td>${result.cost.toFixed(2)}</td>
            <td>
                <button class="btn-warning" onclick="editItem(${index})">Alterar</button>
                <button class="btn-danger" onclick="deleteItem(${index})">Excluir</button>
            </td>
        </tr>`;
    });

    document.getElementById('totals').innerText =
        `Total Consumo: ${totalConsumption.toFixed(2)} kWh | Total Custo: R$ ${totalCost.toFixed(2)}`;

    localStorage.setItem("equipmentList", JSON.stringify(equipmentList));

    updateChart();
}

// ================= EDIT =================
function editItem(index) {
    const item = equipmentList[index];
    document.getElementById('name').value = item.name;
    document.getElementById('quantity').value = item.quantity;
    document.getElementById('power').value = item.power;
    document.getElementById('hours').value = item.hours;
    document.getElementById('days').value = item.days;
    document.getElementById('price').value = item.price;
    editIndex = index;
}

// ================= DELETE =================
function deleteItem(index) {
    equipmentList.splice(index, 1);
    render();
}

// ================= RESET =================
function resetAll() {
    if (confirm("Deseja limpar todos os dados?")) {
        equipmentList = [];
        localStorage.removeItem("equipmentList");
        render();
    }
}

// ================= CLEAR =================
function clearForm() {
    document.getElementById('name').value = '';
    document.getElementById('quantity').value = 1;
    document.getElementById('power').value = '';
    document.getElementById('hours').value = '';
}

// ================= CHART =================
function updateChart() {
    chart.data.labels = equipmentList.map(item => item.name);
    chart.data.datasets[0].data =
        equipmentList.map(item => calculate(item).consumption);
    chart.update();
}

// ================= PDF =================
function exportPDF() {

    if (equipmentList.length === 0) {
        alert("Nenhum dado para exportar.");
        return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    let totalConsumption = 0;
    let totalCost = 0;

    equipmentList.forEach(item => {
        const result = calculate(item);
        totalConsumption += result.consumption;
        totalCost += result.cost;
    });

    doc.setFontSize(18);
    doc.text("RELATÓRIO DE CONSUMO ELÉTRICO", 105, 20, { align: "center" });

    doc.setFontSize(12);
    doc.text("Ferragem na Mão", 105, 28, { align: "center" });

    let y = 40;

    equipmentList.forEach(item => {
        const result = calculate(item);

        doc.text(
            `${item.name} | Qtd:${item.quantity} | ${result.consumption.toFixed(2)} kWh | R$ ${result.cost.toFixed(2)}`,
            15,
            y
        );

        y += 8;
    });

    y += 10;

    doc.setFontSize(14);
    doc.text(`TOTAL CONSUMO: ${totalConsumption.toFixed(2)} kWh`, 15, y);
    y += 8;
    doc.text(`TOTAL CUSTO: R$ ${totalCost.toFixed(2)}`, 15, y);

    y += 15;

    const canvas = document.getElementById("consumptionChart");
    const img = canvas.toDataURL("image/png");

    doc.addImage(img, "PNG", 15, y, 180, 80);

    doc.save("relatorio_consumo_ferragem_na_mao.pdf");
}