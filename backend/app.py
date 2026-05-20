from flask import Flask, render_template, request, jsonify, redirect, url_for, send_from_directory
from werkzeug.utils import secure_filename
import os
from llm_chain import ask_ai, ask_ai_from_image
from embeddings import create_vectoreDB
import uuid
from datetime import datetime
from dotenv import load_dotenv
from pymongo import MongoClient
from werkzeug.security import generate_password_hash, check_password_hash

load_dotenv()

app = Flask(__name__)

import certifi

# Initialize MongoDB Connection
mongo_uri = os.getenv("MONGODB_URI")
if not mongo_uri:
    raise ValueError("MONGODB_URI environment variable not set. Please check your .env file.")

try:
    client = MongoClient(
        mongo_uri, 
        serverSelectionTimeoutMS=5000,
        tlsCAFile=certifi.where(),
        tlsAllowInvalidCertificates=True
    )
    db = client['recipe_chatbot']
    users_collection = db['users']



    # Trigger a quick check to see if connection works
    client.admin.command('ping')
    print("Successfully connected to MongoDB Atlas!")
except Exception as e:
    print(f"Error connecting to MongoDB: {e}")

@app.route('/api/auth/check-email', methods=['POST'])
def check_email():
    try:
        data = request.get_json() or {}
        email = data.get('email', '').strip().lower()
        if not email:
            return jsonify({'error': 'Email is required'}), 400
        
        user = users_collection.find_one({'email': email})
        return jsonify({'exists': user is not None})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/auth/signup', methods=['POST'])
def signup():
    try:
        data = request.get_json() or {}
        email = data.get('email', '').strip().lower()
        password = data.get('password', '')
        name = data.get('name', '').strip()

        if not email or not password or not name:
            return jsonify({'error': 'All fields (name, email, password) are required'}), 400

        if users_collection.find_one({'email': email}):
            return jsonify({'error': 'User already exists'}), 400

        hashed_password = generate_password_hash(password)
        new_user = {
            'email': email,
            'password': hashed_password,
            'name': name,
            'created_at': datetime.utcnow()
        }
        users_collection.insert_one(new_user)

        return jsonify({
            'success': True,
            'user': {
                'email': email,
                'name': name
            }
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/auth/login', methods=['POST'])
def login():
    try:
        data = request.get_json() or {}
        email = data.get('email', '').strip().lower()
        password = data.get('password', '')

        if not email or not password:
            return jsonify({'error': 'Email and password are required'}), 400

        user = users_collection.find_one({'email': email})
        if not user or not check_password_hash(user['password'], password):
            return jsonify({'error': 'Invalid email or password'}), 401

        return jsonify({
            'success': True,
            'user': {
                'email': user['email'],
                'name': user.get('name', '')
            }
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500


app.config['UPLOAD_FOLDER'] = 'uploads'
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

# In-memory session storage
session_store = {}
session_titles = {}

def get_or_create_title(session_id, messages):
    title = session_titles.get(session_id)
    if not title or title == "New session" or title.startswith("Session "):
        user_messages = [msg for msg in messages if msg["sender"] == "user"]
        if user_messages:
            try:
                from llm_chain import generate_session_title
                title = generate_session_title(user_messages[0]["content"])
                session_titles[session_id] = title
            except Exception as e:
                print(f"Error generating session title: {e}")
                title = user_messages[0]["content"][:30] + "..." if len(user_messages[0]["content"]) > 30 else user_messages[0]["content"]
        else:
            title = f"Session {session_id[:8]}" if title != "New session" else "New session"
    return title


@app.route('/')
def index():
    return send_from_directory('static_react', 'index.html')

@app.route('/<path:path>')
def serve_react(path):
    if path.startswith('api/'):
        return 'Not found', 404
    try:
        return send_from_directory('static_react', path)
    except FileNotFoundError:
        return send_from_directory('static_react', 'index.html')

@app.route('/generate', methods=['POST'])
def generate():
    session_id = request.args.get("session_id")
    role = request.form.get('role', 'chef')
    model_name = request.form.get('llm_name', '4o')
    text = request.form.get('text')
    image = request.files.get('image')
    pdf = request.files.get('pdf')

    # New fields for seasonal suggestion
    month = request.form.get('month')
    region = request.form.get('region')

    messages = session_store.setdefault(session_id, [])

    if pdf and pdf.filename.endswith('.pdf'):
        pdf_path = os.path.join("data", secure_filename(pdf.filename))
        pdf.save(pdf_path)
        create_vectoreDB(pdf_path)

    if image and image.filename != "":
        filename = secure_filename(image.filename)
        image_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        image.save(image_path)
        recipe = ask_ai_from_image(image_path, model_name=model_name, role=role)

        msg_id = str(uuid.uuid4())
        messages.append({
            "id": msg_id,
            "content": "Image uploaded.",
            "sender": "user",
            "parent_id": None,
            "timestamp": datetime.utcnow().isoformat()
        })
        messages.append({
            "id": str(uuid.uuid4()),
            "content": recipe,
            "sender": "ai",
            "parent_id": msg_id,
            "timestamp": datetime.utcnow().isoformat()
        })

        all_responses = [msg["content"] for msg in reversed(messages) if msg["sender"] == "ai"]

        return render_template('index.html', response=recipe, selected_role=role, user_input="Image uploaded.",
                               session_id=session_id, history=messages,
                               all_sessions=list(session_store.keys()), all_responses=all_responses)

    elif text:
        # Compose prompt with seasonal context if provided
        prompt_text = text
        if month and region:
            prompt_text = (
                f"You are a recipe expert. Suggest recipes using seasonal ingredients "
                f"for the month of {month} in {region}.\nUser query: {text}"
            )
        
        response = ask_ai(query=prompt_text, model_name=model_name, role=role)

        msg_id = str(uuid.uuid4())
        messages.append({
            "id": msg_id,
            "content": text,
            "sender": "user",
            "parent_id": None,
            "timestamp": datetime.utcnow().isoformat()
        })
        messages.append({
            "id": str(uuid.uuid4()),
            "content": response,
            "sender": "ai",
            "parent_id": msg_id,
            "timestamp": datetime.utcnow().isoformat()
        })

        all_responses = [msg["content"] for msg in reversed(messages) if msg["sender"] == "ai"]

        return render_template('index.html', response=response, selected_role=role, user_input=text,
                               session_id=session_id, history=messages,
                               all_sessions=list(session_store.keys()), all_responses=all_responses)

    return render_template('index.html', response="Please enter a query or upload an image.",
                           session_id=session_id, history=messages,
                           all_sessions=list(session_store.keys()), all_responses=[])

@app.route('/reply', methods=['POST'])
def reply():
    data = request.get_json()
    parent_id = data.get('parent_id')
    content = data.get('message')
    role = data.get('role', 'chef')
    model_name = data.get('model_name', '4o')
    session_id = data.get('session_id')

    messages = session_store.setdefault(session_id, [])

    user_msg_id = str(uuid.uuid4())
    messages.append({
        "id": user_msg_id,
        "content": content,
        "sender": "user",
        "parent_id": parent_id,
        "timestamp": datetime.utcnow().isoformat()
    })

    ai_response = ask_ai(content, model_name=model_name, role=role)

    messages.append({
        "id": str(uuid.uuid4()),
        "content": ai_response,
        "sender": "ai",
        "parent_id": user_msg_id,
        "timestamp": datetime.utcnow().isoformat()
    })

    return jsonify(success=True)

@app.route('/api/chat/<session_id>')
def api_chat(session_id):
    history = session_store.get(session_id, [])
    all_sessions = list(session_store.keys())
    all_responses = [msg["content"] for msg in reversed(history) if msg["sender"] == "ai"]
    title = get_or_create_title(session_id, history)
    return jsonify({
        'session_id': session_id,
        'history': history,
        'all_sessions': all_sessions,
        'all_responses': all_responses,
        'title': title
    })

@app.route('/api/generate', methods=['POST'])
def api_generate():
    session_id = request.form.get("session_id")
    role = request.form.get('role', 'chef')
    model_name = request.form.get('llm_name', '4o')
    text = request.form.get('text')
    image = request.files.get('image')
    pdf = request.files.get('pdf')

    # New fields for seasonal suggestion
    month = request.form.get('month')
    region = request.form.get('region')

    messages = session_store.setdefault(session_id, [])

    if pdf and pdf.filename.endswith('.pdf'):
        pdf_path = os.path.join("data", secure_filename(pdf.filename))
        pdf.save(pdf_path)
        create_vectoreDB(pdf_path)

    if image and image.filename != "":
        filename = secure_filename(image.filename)
        image_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        image.save(image_path)
        recipe = ask_ai_from_image(image_path, model_name=model_name, role=role)

        msg_id = str(uuid.uuid4())
        messages.append({
            "id": msg_id,
            "content": "Image uploaded.",
            "sender": "user",
            "parent_id": None,
            "timestamp": datetime.utcnow().isoformat()
        })
        messages.append({
            "id": str(uuid.uuid4()),
            "content": recipe,
            "sender": "ai",
            "parent_id": msg_id,
            "timestamp": datetime.utcnow().isoformat()
        })

        all_responses = [msg["content"] for msg in reversed(messages) if msg["sender"] == "ai"]
        title = get_or_create_title(session_id, messages)

        return jsonify({
            'response': recipe,
            'selected_role': role,
            'user_input': "Image uploaded.",
            'session_id': session_id,
            'history': messages,
            'all_sessions': list(session_store.keys()),
            'all_responses': all_responses,
            'title': title
        })

    elif text:
        # Compose prompt with seasonal context if provided
        prompt_text = text
        if month and region:
            prompt_text = (
                f"You are a recipe expert. Suggest recipes using seasonal ingredients "
                f"for the month of {month} in {region}.\nUser query: {text}"
            )
        
        response = ask_ai(query=prompt_text, model_name=model_name, role=role)

        msg_id = str(uuid.uuid4())
        messages.append({
            "id": msg_id,
            "content": text,
            "sender": "user",
            "parent_id": None,
            "timestamp": datetime.utcnow().isoformat()
        })
        messages.append({
            "id": str(uuid.uuid4()),
            "content": response,
            "sender": "ai",
            "parent_id": msg_id,
            "timestamp": datetime.utcnow().isoformat()
        })

        all_responses = [msg["content"] for msg in reversed(messages) if msg["sender"] == "ai"]
        title = get_or_create_title(session_id, messages)

        return jsonify({
            'response': response,
            'selected_role': role,
            'user_input': text,
            'session_id': session_id,
            'history': messages,
            'all_sessions': list(session_store.keys()),
            'all_responses': all_responses,
            'title': title
        })

    return jsonify({'error': 'Please enter a query or upload an image.'}), 400

@app.route('/api/new_session')
def api_new_session():
    session_id = str(uuid.uuid4())
    session_store[session_id] = []
    session_titles[session_id] = "New session"
    return jsonify({'session_id': session_id})

if __name__ == '__main__':
    app.run(debug=True)
