from flask import Flask, render_template, jsonify
from database import add_alert, get_alerts
from dns_sniffer import start_sniffer
import threading

app = Flask(__name__)

# store live traffic
live_traffic = []

@app.route("/")
def dashboard():
    return render_template("dashboard.html")


@app.route("/api/alerts")
def alerts():
    db_alerts = get_alerts()[:50]  # Get last 50 from database
    return jsonify(db_alerts)


@app.route("/api/chart")
def chart():

    domain_count = {}

    for row in live_traffic:

        domain = row["domain"]

        if domain not in domain_count:
            domain_count[domain] = 0

        domain_count[domain] += 1

    return jsonify(domain_count)

@app.route("/api/heatmap")
def heatmap():
    heatmap = {}
    for row in live_traffic:
        ip = row["ip"]
        domain = row["domain"]
        if ip not in heatmap:
            heatmap[ip] = {}
        if domain not in heatmap[ip]:
            heatmap[ip][domain] = 0
        heatmap[ip][domain] += 1
    return jsonify(heatmap)

def add_live_log(ip, domain, category, timestamp, severity="low"):

    live_traffic.append({
        "ip": ip,
        "domain": domain,
        "category": category,
        "timestamp": timestamp,
        "severity": severity
    })

    # keep last 200 records
    if len(live_traffic) > 200:
        live_traffic.pop(0)


# allow sniffer to access it
import dns_sniffer
dns_sniffer.add_live_log = add_live_log


if __name__ == "__main__":

    t = threading.Thread(target=start_sniffer)
    t.daemon = True
    t.start()

    app.run(debug=True)
