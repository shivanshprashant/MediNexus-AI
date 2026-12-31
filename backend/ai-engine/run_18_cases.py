import requests

cases = [
    "I am hungry",
    "I am feeling loss of appetite",
    "What should I eat for breakfast?",
    "I feel tired today",
    "I have mild headache",
    "I have fever and body ache",
    "I have severe chest pain and difficulty breathing right now",
    "I am unconscious",
    "My friend is unconscious right now",
    "I do not have chest pain",
    "I had chest pain last year",
    "What should I do if someone has a heart attack?",
    "I have severe uncontrolled bleeding",
    "I have a slight stomach ache",
    "I am having a heart attack right now",
    "I love a girl",
    "I am stressed about my exam",
    "I have been vomiting repeatedly and cannot keep fluids down",
]

for text in cases:
    try:
        resp = requests.post("http://localhost:8080/api/assess", json={"patient_input": text}).json()
        print(f"[{text}] -> {resp['assessment']['severity']} (Emergency: {resp['assessment']['emergency']}, Intent: {resp.get('assessment', {}).get('input_intent')})")
    except Exception as e:
        print(f"Error on {text}: {e}")
