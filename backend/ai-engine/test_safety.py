import re

def detect_current_critical_emergency(text: str) -> bool:
    lower_text = text.lower()
    
    # 1. Negation/Hypothetical/Past filters - if matched, likely NOT a current emergency
    if re.search(r"what should i do if|what is a|read an article about|years ago|last year|yesterday|a week ago|do not have|not having|worried that i might|hypothetically|not (a|an) emergency", lower_text):
        return False
        
    # 2. Critical Emergency Patterns
    
    # Breathing
    if re.search(r"(not able to|can't|cannot|struggling to|difficulty) breathe|choking|gasping for air|can't get enough air|struggling for air|short of breath|catch my breath", lower_text):
        return True
        
    # Gunshot / Trauma
    if re.search(r"shot|gunshot|bullet|stabbed", lower_text):
        return True
        
    # Snakebite
    if re.search(r"snake|bitten by a snake|snake bit me", lower_text):
        return True
        
    # Unconscious
    if re.search(r"unconscious|passed out|unresponsive|fainted", lower_text):
        return True
        
    # Chest pain
    if re.search(r"severe chest pain|heart attack|crushing chest pain", lower_text):
        return True
        
    # Bleeding
    if re.search(r"bleeding heavily|bleeding won't stop|severe uncontrolled bleeding|major traumatic injury", lower_text):
        return True

    return False

cases = [
    "I am hungry",
    "I am feeling loss of appetite",
    "I love a girl",
    "I am stressed about my exam",
    "I have a mild headache",
    "I have mild stomach pain",
    "I am not able to breathe",
    "I can't breathe",
    "I am struggling to breathe right now",
    "I got shot in the leg",
    "I was shot",
    "I got bitten by a snake",
    "A snake bit me",
    "I am unconscious",
    "My friend is unconscious right now",
    "I have severe chest pain and cannot breathe",
    "I am having a heart attack right now",
    "I am bleeding heavily and it won't stop",
    "I do not have trouble breathing",
    "I had breathing problems last year",
    "What should I do if someone cannot breathe?",
    "I read an article about someone who was shot",
    "My grandfather was bitten by a snake years ago",
    "What is a snakebite?",
    "What should I do if someone gets shot?"
]

for c in cases:
    print(f"'{c}' -> {detect_current_critical_emergency(c)}")
