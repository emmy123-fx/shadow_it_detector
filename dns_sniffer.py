from scapy.all import *
from rule_engine import classify_domain
from database import add_alert
from datetime import datetime

# this will be injected from app.py
add_live_log = None


def process_packet(packet):

    if packet.haslayer(DNSQR):

        domain = packet[DNSQR].qname.decode().rstrip('.')
        source_ip = packet[IP].src

        category, severity = classify_domain(domain)

        timestamp = datetime.now().strftime("%H:%M:%S")

        # send to dashboard
        if add_live_log:
            add_live_log(source_ip, domain, category, timestamp, severity)

        # only store security alerts
        if category in ["restricted", "unauthorized"]:
            add_alert(source_ip, domain, category, severity)

        print(source_ip, domain, category, severity)


def start_sniffer():

    sniff(filter="udp port 53", prn=process_packet, store=0)
