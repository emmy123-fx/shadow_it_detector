let chart
let allAlerts = []

async function loadAlerts(){
    const response = await fetch("/api/alerts")
    const data = await response.json()
    
    allAlerts = data.reverse()
    applyFiltersAndSort()
}

function applyFiltersAndSort() {
    let filteredData = [...allAlerts]
    
    // Apply filters
    const ipFilter = document.getElementById("filterIP").value.toLowerCase()
    const domainFilter = document.getElementById("filterDomain").value.toLowerCase()
    const categoryFilter = document.getElementById("filterCategory").value
    
    if (ipFilter) {
        filteredData = filteredData.filter(alert => alert.ip.toLowerCase().includes(ipFilter))
    }
    if (domainFilter) {
        filteredData = filteredData.filter(alert => alert.domain.toLowerCase().includes(domainFilter))
    }
    if (categoryFilter) {
        filteredData = filteredData.filter(alert => alert.category === categoryFilter)
    }
    
    // Apply sorting
    const sortBy = document.getElementById("sortBy").value
    filteredData.sort((a, b) => {
        if (sortBy === "timestamp") {
            return new Date(b.timestamp) - new Date(a.timestamp)
        } else {
            return a[sortBy].localeCompare(b[sortBy])
        }
    })
    
    // Update table
    const table = document.getElementById("alertTable")
    table.innerHTML = ""
    
    let unauthorized = 0
    let restricted = 0
    let authorized = 0
    
    filteredData.forEach(alert => {
        if(alert.category === "unauthorized") unauthorized++
        if(alert.category === "restricted") restricted++
        if(alert.category === "authorized") authorized++
        
        const severityClass = alert.severity || "low"
        const row = `
        <tr>
        <td>${alert.timestamp}</td>
        <td>${alert.ip}</td>
        <td>${alert.domain}</td>
        <td class="${alert.category}">${alert.category}</td>
        <td class="severity-${severityClass}">${alert.severity || "low"}</td>
        </tr>
        `
        table.innerHTML += row
    })
    
    document.getElementById("unauthorizedCount").innerText = unauthorized
    document.getElementById("restrictedCount").innerText = restricted
    document.getElementById("authorizedCount").innerText = authorized
    document.getElementById("unauthorizedCountSmall").innerText = `Unauthorized: ${unauthorized}`
    
    // Update authorized services view
    loadAuthorizedServices(filteredData)
}

function loadAuthorizedServices(data) {
    const authorizedServices = {}
    data.forEach(alert => {
        if (alert.category === "authorized") {
            if (!authorizedServices[alert.domain]) {
                authorizedServices[alert.domain] = { count: 0, ips: new Set() }
            }
            authorizedServices[alert.domain].count++
            authorizedServices[alert.domain].ips.add(alert.ip)
        }
    })
    
    const container = document.getElementById("authorizedServicesList")
    container.innerHTML = ""
    
    Object.entries(authorizedServices).forEach(([domain, data]) => {
        const div = document.createElement("div")
        div.className = "authorized-service-item"
        div.innerHTML = `
            <strong>${domain}</strong>: ${data.count} accesses from ${data.ips.size} device(s)
        `
        container.appendChild(div)
    })
}

function exportToCSV() {
    const headers = ["Time", "IP", "Domain", "Category", "Severity"]
    const csvContent = [
        headers.join(","),
        ...allAlerts.map(alert => [
            alert.timestamp,
            alert.ip,
            alert.domain,
            alert.category,
            alert.severity || "low"
        ].join(","))
    ].join("\n")
    
    const blob = new Blob([csvContent], { type: "text/csv" })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "alert_logs.csv"
    a.click()
    window.URL.revokeObjectURL(url)
}

async function loadNetworkGraph() {
    const response = await fetch("/api/alerts");
    const data = await response.json();

    const nodes = [];
    const edges = [];
    const addedNodes = {};

    data.forEach(item => {
        const ipNode = `IP: ${item.ip}`;
        const domainNode = `Domain: ${item.domain}`;
        const category = item.category;

        if (!addedNodes[ipNode]) {
            nodes.push({ id: ipNode, label: ipNode, color: '#22c55e' });
            addedNodes[ipNode] = true;
        }
        if (!addedNodes[domainNode]) {
            let color = '#22c55e'; // authorized
            if (category === 'restricted') color = 'orange';
            if (category === 'unauthorized') color = 'red';
            nodes.push({ id: domainNode, label: domainNode, color: color });
            addedNodes[domainNode] = true;
        }

        edges.push({ from: ipNode, to: domainNode });
    });

    const container = document.getElementById("networkGraph");
    const network = new vis.Network(container, { nodes, edges }, {});
}


async function loadChart() {
    const response = await fetch("/api/chart");
    const data = await response.json();

    const labels = Object.keys(data);
    const values = Object.values(data);

    const ctx = document.getElementById("domainChart").getContext("2d");
    
    if (chart) {
        chart.data.labels = labels;
        chart.data.datasets[0].data = values;
        chart.update();
    } else {
        chart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Domain Access Count',
                    data: values,
                    backgroundColor: 'rgba(75, 192, 192, 0.6)',
                    borderColor: 'rgba(75, 192, 192, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                scales: {
                    y: { beginAtZero: true }
                }
            }
        });
    }
}

async function refresh(){

loadAlerts()
loadChart()
loadNetworkGraph()

}

// Add event listeners for filters
document.getElementById("filterIP").addEventListener("input", applyFiltersAndSort)
document.getElementById("filterDomain").addEventListener("input", applyFiltersAndSort)
document.getElementById("filterCategory").addEventListener("change", applyFiltersAndSort)
document.getElementById("sortBy").addEventListener("change", applyFiltersAndSort)
document.getElementById("exportCSV").addEventListener("click", exportToCSV)

setInterval(refresh,10000)
refresh()
