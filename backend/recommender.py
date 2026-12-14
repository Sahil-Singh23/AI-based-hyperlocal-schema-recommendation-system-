import sys
import json
import os
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import warnings

# Suppress warnings to prevent dirtying stdout json
warnings.filterwarnings('ignore')

def get_recommendations(profile_text):
    try:
        csv_path = os.path.join(os.path.dirname(__file__), 'data', 'schemes.csv')
        
        if not os.path.exists(csv_path):
            print(json.dumps({"error": "Dataset not found. Please sync schemes in Admin Dashboard."}))
            return

        # Load schemes data
        df = pd.read_csv(csv_path)
        
        if df.empty:
            print(json.dumps({"error": "Dataset is empty. Please fetch schemes from the government portal."}))
            return
            
        # Fill missing values to prevent NaNs from breaking string concatenation
        df.fillna('', inplace=True)
        
        # Boost text relevance by repeating critical fields like Title and Tags
        df['combined_text'] = (
            df['Scheme Name'] + " " + df['Scheme Name'] + " " + 
            df['Category'] + " " + df['Category'] + " " + 
            df['Tags'] + " " + df['Tags'] + " " + 
            df['Ministry'] + " " + df['Description']
        )
        
        # Initialize TF-IDF with english stop words
        vectorizer = TfidfVectorizer(stop_words='english')
        
        # Fit and transform the schemes text
        tfidf_matrix = vectorizer.fit_transform(df['combined_text'])
        
        # Transform the profile text
        profile_vector = vectorizer.transform([profile_text])
        
        # Calculate cosine similarity
        similarity_scores = cosine_similarity(profile_vector, tfidf_matrix)
        
        # Get top indices
        sim_scores = list(enumerate(similarity_scores[0]))
        # Sort by similarity score descending
        sim_scores = sorted(sim_scores, key=lambda x: x[1], reverse=True)
        
        # Collect top 5 recommendations where score > 0.05 (threshold to avoid irrelevant noise)
        recommendations = []
        for i, score in sim_scores:
            if score > 0.05:
                recommendations.append({
                    "scheme": str(df.iloc[i]['Scheme Name']),
                    "score": round(float(score), 2),
                    "description": str(df.iloc[i]['Description']),
                    "ministry": str(df.iloc[i]['Ministry']),
                    "tags": str(df.iloc[i]['Tags']),
                    "category": str(df.iloc[i]['Category'])
                })
            
            if len(recommendations) >= 5:
                break
                
        # Always print valid JSON
        print(json.dumps(recommendations))

    except Exception as e:
        # Never expose raw stack traces to users, return a clean json error
        print(json.dumps({"error": "Internal AI Engine Error occurred. Check dataset formats."}))

if __name__ == "__main__":
    if len(sys.argv) > 1:
        # Join all arguments just in case shell splitting occurred
        profile_text = " ".join(sys.argv[1:])
        get_recommendations(profile_text)
    else:
        print(json.dumps({"error": "No profile text provided to AI engine."}))
