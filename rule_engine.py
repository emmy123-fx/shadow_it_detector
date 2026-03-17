import yaml

with open("data/rules.yaml", "r") as file:
    rules = yaml.safe_load(file)

def classify_domain(domain):
    if domain in rules["authorized"]:
        return "authorized", "low"
    
    if domain in rules["restricted"]:
        return "restricted", "medium"
    
    if domain in rules["unauthorized"]:
        return "unauthorized", "high"
    
    return "unknown", "low"
