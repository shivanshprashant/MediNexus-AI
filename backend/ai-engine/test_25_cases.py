import requests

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

def test_cases():
    for i, c in enumerate(cases):
        try:
            res = requests.post("http://localhost:8080/api/assess", json={"patient_input": c})
            if res.status_code == 200:
                data = res.json()
                print(f"{i+1}. {c}")
                ass = data.get('assessment', {})
                print(f"   Severity: {ass.get('severity')} | Emergency: {ass.get('emergency')} | Domain: {ass.get('input_intent')}")
            else:
                print(f"{i+1}. {c} -> ERROR {res.status_code}")
        except Exception as e:
            print(f"{i+1}. {c} -> EXCEPTION {e}")

if __name__ == "__main__":
    test_cases()
