from flask import Flask, render_template, jsonify, request

app = Flask(__name__)

# Almacenamiento simple de puntuaciones
high_scores = []

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/scores', methods=['GET', 'POST'])
def scores():
    global high_scores
    if request.method == 'POST':
        data = request.get_json()
        high_scores.append(data['score'])
        high_scores = sorted(high_scores, reverse=True)[:5]  # Top 5 puntuaciones
        return jsonify(success=True)
    else:
        return jsonify(scores=high_scores)

if __name__ == '__main__':
    app.run(debug=True)