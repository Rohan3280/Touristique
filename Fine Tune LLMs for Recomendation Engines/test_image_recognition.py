import requests
import json
import base64

def test_landmark_identification(image_path):
    """Test the landmark identification endpoint"""
    
    # Read and encode image
    with open(image_path, "rb") as image_file:
        image_data = base64.b64encode(image_file.read()).decode('utf-8')
    
    # Make request
    response = requests.post(
        "http://localhost:8000/identify-landmark",
        json={
            "image_base64": image_data,
            "preferences": ["heritage", "nature"]
        },
        timeout=120
    )
    
    if response.status_code == 200:
        result = response.json()
        
        if result.get("success"):
            print("=" * 60)
            print("LANDMARK IDENTIFIED!")
            print("=" * 60)
            
            landmark = result["landmark"]
            print(f"\nName: {landmark['name']}")
            print(f"City: {landmark['city']}")
            print(f"Category: {landmark['category']}")
            print(f"\nDescription:")
            print(f"{landmark['description']}")
            
            if "entry_fee" in landmark:
                print(f"\nEntry Fee: ₹{landmark['entry_fee']}")
        else:
            print("Failed to identify landmark:")
            print(result.get("error"))
    else:
        print(f"Error: {response.status_code}")
        print(response.text)

if __name__ == "__main__":
    import sys
    
    if len(sys.argv) < 2:
        print("Usage: python test_image_recognition.py <image_path>")
        print("Example: python test_image_recognition.py taj_mahal.jpg")
        sys.exit(1)
    
    image_path = sys.argv[1]
    test_landmark_identification(image_path)