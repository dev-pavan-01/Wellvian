"""
AI Service Module for Wellvian
Coordinates with Groq API (using fast models like llama-3.3-70b-versatile) to generate personalized Indian recipes and yoga routines.
Includes an intelligent Indian Culinary Engine and Yoga Routine Engine fallback.
"""
import json
import uuid
from typing import List, Dict, Any
from groq import Groq
from app.config import settings

class AIService:
    def __init__(self):
        self.api_key = settings.GROQ_API_KEY
        self.model = settings.GROQ_MODEL or "openai/gpt-oss-120b"
        self._groq_client = None

    @property
    def groq_client(self):
        if self._groq_client is None and self.api_key and len(self.api_key.strip()) > 5:
            try:
                self._groq_client = Groq(api_key=self.api_key.strip(), timeout=20.0, max_retries=1)
            except Exception as e:
                print(f"[Groq Init Error] {e}")
                self._groq_client = None
        return self._groq_client

    def get_meal_recommendations(self, ingredients: str, goal: str, diet: str) -> Dict[str, Any]:
        """Generates authentic Indian meals tailored to available ingredients and health goal using Groq."""
        goal_normalized = (goal or "balanced").strip().lower()
        diet_normalized = (diet or "any").strip().lower()

        # Try real Groq API if key is present
        if self.groq_client:
            try:
                ai_result = self._call_groq_for_meals(ingredients, goal_normalized, diet_normalized)
                if ai_result and ai_result.get("recipes"):
                    return {
                        "success": True,
                        "source": "groq_ai",
                        "recipes": ai_result.get("recipes", []),
                        "personalized_note": ai_result.get("personalized_note", f"Meals prepared for your {goal_normalized} goal using ingredients on hand via Groq AI.")
                    }
            except Exception as e:
                print(f"[Notice] Groq API call skipped or failed ({e}). Falling back to Smart Indian Culinary Engine.")

        # Fallback to rich Smart Indian Culinary Engine with strong goal alignment
        recipes = self._smart_engine_meals(ingredients, goal_normalized, diet_normalized)
        
        goal_notes = {
            "protein": "Targeted 3 high-protein Indian meals delivering 14g–22g bioavailable protein per plate.",
            "lighter": "Curated 3 light, digestion-friendly Indian meals under 280 kcal with zero heavy oil.",
            "energy": "Structured 3 sustained-energy Indian meals featuring complex grains and active spices.",
            "balanced": "Prepared 3 wholesome Indian everyday meals with balanced macros and gut-friendly spices."
        }

        # Check for regional South Indian or Ragi ingredient spotlight
        ing_lower = (ingredients or "").lower()
        if any(k in ing_lower for k in ["ragi", "nachni", "finger millet", "mandua"]):
            custom_note = "Targeted authentic South Indian Finger Millet (Ragi) recipes — supercharged with 344mg calcium, iron, and slow-release complex carbs."
        elif any(k in ing_lower for k in ["dosa", "idli", "sambar", "mudde", "pesarattu", "curd rice", "rasam"]):
            custom_note = "Curated authentic South Indian staples featuring probiotic fermentation, clean lentils, and gut-soothing tadkas."
        else:
            custom_note = goal_notes.get(goal_normalized, f"Customized 3 nutritious Indian meals focusing on '{goal}' and your kitchen ingredients.")

        return {
            "success": True,
            "source": "smart_engine_fallback",
            "recipes": recipes,
            "personalized_note": custom_note
        }

    def _call_groq_for_meals(self, ingredients: str, goal: str, diet: str) -> Dict[str, Any]:
        """Calls Groq API with structured prompt for Indian cuisine."""
        prompt = f"""
You are the master chef and clinical dietitian for 'Wellvian', an Indian wellness web app.
A user has provided the following pantry ingredients and wellness goal:
- INGREDIENTS ON HAND: {ingredients}
- HEALTH GOAL: {goal} (balanced, protein, lighter, energy)
- DIET PREFERENCE: {diet} (vegetarian, vegan, eggetarian, any)

CRITICAL INSTRUCTION: Your 3 Indian recipe recommendations MUST strictly serve the user's '{goal}' goal:
- If goal is 'protein': maximize protein (paneer, dal, sprouts, soya, eggs, besan, pesarattu) with 15g+ protein per serving.
- If goal is 'lighter': keep under 280 kcal, low oil, high water content vegetables (lauki, spinach, cucumber, light dal, rasam).
- If goal is 'energy': use complex carbs, millets, ragi (finger millet), oats, brown rice, nuts, and vitality-boosting spices.
- If goal is 'balanced': provide a complete micro and macronutrient Indian home meal.

SOUTH INDIAN & REGIONAL CUISINE SPECIALTY:
- Seamlessly support authentic South Indian dishes (Karnataka, Tamil Nadu, Andhra, Kerala).
- If the user provides 'ragi', 'millet', 'dosa', 'idli', 'sambar', 'curd', or South Indian staples, generate authentic regional dishes such as:
  * Crispy Ragi Dosa (Finger Millet Dosa)
  * Karnataka Ragi Mudde (Steamed Millet Ball) with Drumstick Toor Dal Sambar
  * Ragi Masala Rotti with grated carrots, onions, and curry leaves
  * Andhra Moong Dal Pesarattu (Green gram crepe)
  * Steamed Idli with high-protein vegetable Sambar
  * South Indian Curd Rice with mustard seed and curry leaf tadka

- Write ALL text (titles, descriptions, ingredients, instructions) strictly in English using romanized Indian dish names (e.g. Palak Paneer, Ragi Mudde, Moong Dal Khichdi). NEVER include Hindi/Devanagari script or bilingual slash translations.

Respond strictly with valid JSON conforming to this exact structure:
{{
  "recipes": [
    {{
      "id": "recipe-1",
      "title": "Dish Name in English only (e.g. Palak Paneer Bhurji)",
      "meal_type": "LUNCH · HIGH PROTEIN",
      "diet": "Vegetarian",
      "prep_time": "20 mins",
      "calories": 320,
      "protein": "18g",
      "fibre": "6g",
      "description": "2-line engaging explanation of why this dish works well for their goal.",
      "ingredients_used": ["spinach", "paneer", "onion"],
      "additional_needed": ["salt", "turmeric", "cumin"],
      "tags": ["High protein", "Quick prep", "Under 350 kcal"],
      "benefits": "Rich in iron and vegetarian protein, easy on digestion.",
      "instructions": [
        "Heat 1 tsp oil with cumin seeds.",
        "Saute chopped onions and ginger.",
        "Add spinach puree and paneer cubes, simmer for 5 mins."
      ]
    }}
  ],
  "personalized_note": "A warm 1-line dietitian note for the user."
}}
"""
        completion = self.groq_client.chat.completions.create(
            messages=[
                {"role": "system", "content": "You are an expert Indian culinary AI and nutritionist. Output strictly valid JSON."},
                {"role": "user", "content": prompt}
            ],
            model=self.model,
            temperature=0.3,
            response_format={"type": "json_object"}
        )
        content = completion.choices[0].message.content
        return json.loads(content)

    def _smart_engine_meals(self, ingredients: str, goal: str, diet: str) -> List[Dict[str, Any]]:
        """
        Intelligent Indian Culinary Engine that adapts recipes to BOTH ingredients and health goal.
        """
        text = ingredients.lower()
        diet = diet.lower()
        goal = goal.lower()
        is_vegan = diet == "vegan"
        meal_diet = "Vegan" if is_vegan else "Vegetarian"

        pantry_list = [i.strip() for i in ingredients.split(",") if i.strip()]
        recipes = []

        # ==================== 1. SPECIALTY: RAGI & SOUTH INDIAN CUISINE ====================
        has_ragi = any(k in text for k in ["ragi", "millet", "nachni", "finger millet", "mandua", "kodra"])
        has_south_indian = any(k in text for k in ["dosa", "idli", "sambar", "rasam", "mudde", "rotti", "pesarattu", "curd rice", "thayir", "upma", "pongal"])

        if has_ragi:
            # Ragi Recipe 1: Crispy Instant Ragi Dosa
            recipes.append({
                "id": str(uuid.uuid4())[:8],
                "title": "Crispy Instant Ragi Dosa (Finger Millet)",
                "meal_type": "BREAKFAST · HIGH CALCIUM & FIBRE",
                "diet": meal_diet,
                "prep_time": "15 mins",
                "calories": 210,
                "protein": "8g",
                "description": "Crisp and golden South Indian crepes made with nutrient-dense ragi flour, curd, cumin, and fresh ginger.",
                "ingredients_used": ["ragi", "curd" if "curd" in text or "dahi" in text else "water", "onion" if "onion" in text else "green chillies"],
                "additional_needed": ["cumin seeds", "ginger", "curry leaves", "salt", "1 tsp cold-pressed oil"],
                "tags": ["South Indian", "High Calcium (344mg)", "Diabetic Friendly", "Low GI"],
                "benefits": "Packed with 344mg of calcium per 100g to strengthen bone density, with high dietary fibre for smooth blood glucose regulation.",
                "instructions": [
                    "Whisk ragi flour with equal parts rice flour or sooji, whisked curd/water, minced ginger, cumin seeds, and rock salt into a thin, pourable batter.",
                    "Pour a ladleful on a piping hot seasoned cast iron tawa starting from the outer edge inward.",
                    "Drizzle 1/2 tsp oil around the edges and cook on medium flame until crisp; fold and serve hot with fresh coconut chutney or sambar."
                ]
            })

            # Ragi Recipe 2: Karnataka Ragi Mudde with Toor Dal Sambar
            recipes.append({
                "id": str(uuid.uuid4())[:8],
                "title": "Karnataka Ragi Mudde with Toor Dal Sambar",
                "meal_type": "LUNCH · SUSTAINED ENERGY",
                "diet": "Vegan" if is_vegan else "Vegetarian",
                "prep_time": "20 mins",
                "calories": 310,
                "protein": "14g",
                "description": "Authentic Karnataka steamed finger millet dumplings paired with a protein-rich toor dal and drumstick sambar.",
                "ingredients_used": ["ragi", "dal" if "dal" in text or "sambar" in text else "toor dal", "onion" if "onion" in text else "drumstick"],
                "additional_needed": ["sambar powder", "mustard seeds", "hing", "tamarind", "curry leaves"],
                "tags": ["Karnataka Heritage", "Zero Oil Dumpling", "High Fibre", "Sustained Fullness"],
                "benefits": "Zero added oil, high resistant starch that digests gradually to sustain energy and muscle satiety for 5+ hours.",
                "instructions": [
                    "Boil 2 cups of water with a pinch of salt and 1 tbsp ragi flour slurry.",
                    "Gradually add 1 cup ragi flour, stirring continuously with a wooden stick (mudde kolu) to avoid lumps.",
                    "Cover and steam on low flame for 5 minutes, then shape into smooth glossy balls using wet palms.",
                    "Serve hot alongside piping-hot vegetable toor dal sambar."
                ]
            })

            # Ragi Recipe 3: Spiced Ragi Masala Rotti (Akki/Ragi Rotti style)
            recipes.append({
                "id": str(uuid.uuid4())[:8],
                "title": "Spiced Ragi Masala Rotti",
                "meal_type": "DINNER · MINERAL-DENSE",
                "diet": "Vegan",
                "prep_time": "18 mins",
                "calories": 240,
                "protein": "7g",
                "description": "Rustic Karnataka flatbreads pressed thin with finely diced onions, grated carrots, green chillies, and fresh curry leaves.",
                "ingredients_used": ["ragi", "onion", "carrot" if "carrot" in text else "coriander"],
                "additional_needed": ["green chili", "curry leaves", "cumin seeds", "salt"],
                "tags": ["South Indian", "High Iron", "Gut Friendly", "Gluten Free"],
                "benefits": "Rich in natural polyphenols and dietary fibre; beta-carotene from carrots synergizes with ragi minerals.",
                "instructions": [
                    "In a wide bowl, combine ragi flour, finely chopped onions, grated carrots, green chillies, and chopped curry leaves.",
                    "Knead with warm water into a soft, non-sticky dough.",
                    "Pat thin directly on a greased cold tawa or parchment paper; cook both sides on medium heat with a few drops of oil until fragrant."
                ]
            })

        elif has_south_indian:
            # South Indian 1: Andhra Moong Dal Pesarattu
            recipes.append({
                "id": str(uuid.uuid4())[:8],
                "title": "Andhra Moong Dal Pesarattu (Green Gram Dosa)",
                "meal_type": "BREAKFAST · HIGH PROTEIN",
                "diet": "Vegan",
                "prep_time": "15 mins",
                "calories": 240,
                "protein": "16g",
                "description": "Wholesome Andhra specialty crepes made with unpolished green moong dal, ginger, and cumin, topped with diced onions.",
                "ingredients_used": ["moong dal" if "moong" in text else "dal", "onion"],
                "additional_needed": ["ginger", "green chili", "cumin seeds", "curry leaves"],
                "tags": ["Andhra Classic", "16g Protein", "Gluten Free", "Zero Fermentation"],
                "benefits": "Clean, bioavailable plant protein with zero fermentation wait time; provides sustained satiety.",
                "instructions": [
                    "Grind soaked whole green moong dal with ginger, green chillies, cumin seeds, and rock salt into a semi-thick batter.",
                    "Spread a ladleful on a hot tawa in a circular motion; sprinkle finely chopped onions on top.",
                    "Drizzle minimal oil and roast until crisp and golden brown; serve with ginger pachadi or coconut chutney."
                ]
            })

            # South Indian 2: Steamed Idli with Drumstick Toor Dal Sambar
            recipes.append({
                "id": str(uuid.uuid4())[:8],
                "title": "Steamed Soft Idli with Vegetable Sambar",
                "meal_type": "BREAKFAST / DINNER · GUT HEALING",
                "diet": "Vegan",
                "prep_time": "20 mins",
                "calories": 230,
                "protein": "11g",
                "description": "Pillowy steamed rice-lentil cakes paired with protein-rich tamarind, toor dal, and drumstick sambar.",
                "ingredients_used": ["dal", "tomato" if "tomato" in text else "onion"],
                "additional_needed": ["idli batter", "sambar powder", "mustard seeds", "hing", "curry leaves"],
                "tags": ["Fermented Probiotic", "Oil Free", "South Indian Staple", "Light on Stomach"],
                "benefits": "Natural fermentation multiplies vitamin B complex and gut probiotics while staying completely fat-free.",
                "instructions": [
                    "Pour fermented idli batter into lightly greased idli moulds; steam for 10-12 minutes until springy.",
                    "Boil toor dal with tomatoes, drumsticks, turmeric, and tamarind pulp.",
                    "Temper sambar with mustard seeds, dried red chilli, hing, and curry leaves; serve warm over idlis."
                ]
            })

            # South Indian 3: Temple-Style South Indian Curd Rice (Thayir Sadam)
            recipes.append({
                "id": str(uuid.uuid4())[:8],
                "title": "Temple-Style South Indian Curd Rice (Thayir Sadam)",
                "meal_type": "LUNCH · PROBIOTIC COOLER",
                "diet": "Vegetarian",
                "prep_time": "10 mins",
                "calories": 260,
                "protein": "8g",
                "description": "Comforting soft-mashed rice folded into fresh curd and tempered with mustard seeds, ginger, and curry leaves.",
                "ingredients_used": ["rice" if "rice" in text else "brown rice", "curd" if "curd" in text or "dahi" in text else "dahi"],
                "additional_needed": ["mustard seeds", "urad dal", "ginger", "green chili", "curry leaves", "hing"],
                "tags": ["Probiotic Rich", "Gut Cooling", "Ayurvedic Pitta Pacifying", "Quick 10m"],
                "benefits": "Active lactobacillus cultures soothe the intestinal lining, cool body heat, and normalize digestion.",
                "instructions": [
                    "Cook rice until very soft and mash gently with a spoon while still warm.",
                    "Fold in fresh whisked curd (dahi) and rock salt.",
                    "In 1 tsp oil, temper mustard seeds, urad dal, grated ginger, and curry leaves until crackling; pour over curd rice and stir."
                ]
            })

        # ==================== 2. GOAL-DRIVEN RECIPES (if still need recipes) ====================

        # A. IF GOAL IS HIGH PROTEIN
        if goal == "protein":
            # 1. Paneer
            if ("paneer" in text or not is_vegan) and len(recipes) < 3:
                recipes.append({
                    "id": str(uuid.uuid4())[:8],
                    "title": "Tawa Paneer Bhurji",
                    "meal_type": "LUNCH · HIGH PROTEIN",
                    "diet": "Vegetarian",
                    "prep_time": "15 mins",
                    "calories": 340,
                    "protein": "21g",
                    "description": "Crumbled fresh paneer tossed with caramelized onions, tomatoes, and ground coriander for maximal protein density.",
                    "ingredients_used": ["paneer", "onion", "tomato"],
                    "additional_needed": ["green chili", "coriander powder", "turmeric", "garam masala"],
                    "tags": ["High Protein", "21g Protein", "Low Carb", "Quick 15m"],
                    "benefits": "Delivers 21g of bioavailable dairy protein to accelerate muscle recovery and satiety.",
                    "instructions": [
                        "Crumble fresh paneer with your fingers.",
                        "Saute diced onions and green chilies in 1 tsp ghee/oil until golden.",
                        "Add diced tomatoes, turmeric, and coriander powder; cook until soft.",
                        "Toss in paneer, cook on medium heat for 2 minutes, and garnish with fresh coriander."
                    ]
                })

            # 2. Egg option (if eggetarian or egg mentioned)
            if ("egg" in text or diet == "eggetarian") and diet not in {"vegan", "vegetarian"} and len(recipes) < 3:
                recipes.append({
                    "id": str(uuid.uuid4())[:8],
                    "title": "Desi Masala Egg Bhurji",
                    "meal_type": "DINNER · HIGH PROTEIN",
                    "diet": "Eggetarian",
                    "prep_time": "12 mins",
                    "calories": 260,
                    "protein": "18g",
                    "description": "Dhabha-style spiced scrambled eggs with crunchy onions, fresh tomatoes, and green chillies.",
                    "ingredients_used": ["eggs", "onion", "tomato"],
                    "additional_needed": ["ginger", "green chili", "fresh coriander"],
                    "tags": ["High Protein", "18g Protein", "Quick Prep"],
                    "benefits": "Complete protein with all essential amino acids to support muscle synthesis.",
                    "instructions": [
                        "Whisk 3 whole eggs with rock salt and black pepper.",
                        "Saute diced onions and tomatoes in 1 tsp oil.",
                        "Pour in eggs and stir gently over low flame until soft curds form."
                    ]
                })

            # 3. Chana / Chickpeas Protein Salad
            if len(recipes) < 3:
                recipes.append({
                    "id": str(uuid.uuid4())[:8],
                    "title": "Chatpata Kala Chana Protein Chaat",
                    "meal_type": "SNACK / MEAL · HIGH PROTEIN",
                    "diet": "Vegan",
                    "prep_time": "10 mins",
                    "calories": 250,
                    "protein": "15g",
                    "description": "Steamed black chickpeas tossed with crunchy cucumber, tomato, chaat masala, and toasted cumin.",
                    "ingredients_used": ["kala chana", "onion", "tomato"],
                    "additional_needed": ["lemon juice", "chaat masala", "fresh coriander"],
                    "tags": ["High Protein", "15g Protein", "Plant Based", "High Fibre"],
                    "benefits": "High dietary fibre and complex plant protein for lasting muscle fullness.",
                    "instructions": [
                        "Take 1.5 cups boiled black chickpeas in a mixing bowl.",
                        "Add diced tomatoes, onions, cucumber, and fresh coriander.",
                        "Toss with rock salt, chaat masala, and fresh lemon juice."
                    ]
                })

            # 4. Spiced Moong Dal Cheela
            if len(recipes) < 3:
                recipes.append({
                    "id": str(uuid.uuid4())[:8],
                    "title": "Moong Dal & Besan Protein Cheela",
                    "meal_type": "BREAKFAST · HIGH PROTEIN",
                    "diet": "Vegan",
                    "prep_time": "15 mins",
                    "calories": 240,
                    "protein": "16g",
                    "description": "Savory golden crepes made from soaked and ground yellow moong dal, ajwain, and ginger.",
                    "ingredients_used": ["moong dal", "onion"],
                    "additional_needed": ["ginger", "ajwain", "green chili", "turmeric"],
                    "tags": ["High Protein", "16g Protein", "Gluten Free"],
                    "benefits": "Clean, easily digestible legume protein that provides steady amino acids.",
                    "instructions": [
                        "Blend soaked yellow moong dal with ginger, green chili, and water into a smooth batter.",
                        "Fold in finely chopped onions, salt, and ajwain.",
                        "Pour ladleful on hot tawa, cook both sides with minimal oil until crisp."
                    ]
                })

        # B. IF GOAL IS LIGHTER / WEIGHT LOSS
        elif goal == "lighter":
            # 1. Lauki / Light Palak Dal
            recipes.append({
                "id": str(uuid.uuid4())[:8],
                "title": "Light Palak Moong Dal Soup",
                "meal_type": "DINNER · LIGHT & LEAN",
                "diet": meal_diet,
                "prep_time": "15 mins",
                "calories": 180,
                "protein": "11g",
                "description": "A very light, soothing yellow lentil broth folded with baby spinach and a fragrant zero-oil garlic jeera tadka.",
                "ingredients_used": ["spinach", "dal"],
                "additional_needed": ["garlic", "jeera", "hing", "lemon"],
                "tags": ["Under 200 kcal", "Low Calorie", "Easy Digestion", "Gut Friendly"],
                "benefits": "Extremely gentle on the digestive tract while providing bioavailable plant protein and iron.",
                "instructions": [
                    "Cook yellow moong dal with turmeric and salt in extra water until soft and soupy.",
                    "Add finely shredded spinach and simmer for 3 minutes.",
                    "Temper with dry-roasted cumin seeds and crushed garlic. Squeeze fresh lemon on top."
                ]
            })

            # 2. Tangy Cucumber & Sprout Salad
            recipes.append({
                "id": str(uuid.uuid4())[:8],
                "title": "Kachumber & Moong Sprout Salad",
                "meal_type": "LUNCH · LIGHT & CRISP",
                "diet": "Vegan",
                "prep_time": "10 mins",
                "calories": 160,
                "protein": "9g",
                "description": "Crisp salad of sprouted green moong, diced cucumber, tomatoes, and pink salt with fresh lime.",
                "ingredients_used": ["cucumber", "tomato", "sprouts" if "sprouts" in text else "onion"],
                "additional_needed": ["lemon juice", "chaat masala", "mint leaves"],
                "tags": ["Under 200 kcal", "Raw Enzymes", "High Water Content", "Zero Oil"],
                "benefits": "Hydrating and enzyme-rich raw nutrition with virtually zero fat.",
                "instructions": [
                    "Combine sprouted moong or boiled chana with finely diced cucumber and tomato.",
                    "Dress with fresh lime juice, crushed mint, and roasted cumin powder.",
                    "Toss gently and enjoy chilled as a light lunch or refreshing side."
                ]
            })

            # 3. Steamed Vegetable Khichdi
            recipes.append({
                "id": str(uuid.uuid4())[:8],
                "title": "Light Vegetable Dalia Khichdi",
                "meal_type": "DINNER · LIGHT & SATISFYING",
                "diet": meal_diet,
                "prep_time": "20 mins",
                "calories": 220,
                "protein": "8g",
                "description": "Broken wheat and split lentils simmered with diced carrots, beans, and soothing turmeric.",
                "ingredients_used": ["vegetables", "dal"],
                "additional_needed": ["dalia", "jeera", "hing", "turmeric"],
                "tags": ["Under 250 kcal", "High Fibre", "Comforting"],
                "benefits": "Slow-burning complex carbs and high dietary fibre prevent late-night cravings.",
                "instructions": [
                    "Dry roast broken wheat (dalia) lightly in a pan.",
                    "In a pressure cooker, temper cumin and hing, add diced seasonal veggies, dal, and dalia.",
                    "Add 3.5 cups water, pressure cook for 3 whistles, and serve warm with mint curd."
                ]
            })

        # C. IF GOAL IS ENERGY & VITALITY
        elif goal == "energy":
            recipes.append({
                "id": str(uuid.uuid4())[:8],
                "title": "Desi Masala Oats with Nuts & Veggies",
                "meal_type": "BREAKFAST · SUSTAINED ENERGY",
                "diet": "Vegan",
                "prep_time": "12 mins",
                "calories": 310,
                "protein": "10g",
                "description": "Rolled oats cooked savory Indian style with mustard seeds, green chillies, diced veggies, and crunchy peanuts.",
                "ingredients_used": ["oats", "onion", "tomato"],
                "additional_needed": ["mustard seeds", "curry leaves", "peanuts", "turmeric"],
                "tags": ["Sustained Energy", "Complex Carbs", "Heart Healthy"],
                "benefits": "Beta-glucan soluble fibre provides long-lasting stamina without blood sugar spikes.",
                "instructions": [
                    "Crackle mustard seeds and curry leaves in 1 tsp oil with green chillies and roasted peanuts.",
                    "Saute onions and tomatoes until tender, add turmeric and 1.5 cups water.",
                    "Bring to boil, stir in rolled oats, and cook on low heat for 4 minutes."
                ]
            })

            recipes.append({
                "id": str(uuid.uuid4())[:8],
                "title": "Jeera Matar Brown Rice Pulao",
                "meal_type": "LUNCH · SUSTAINED ENERGY",
                "diet": meal_diet,
                "prep_time": "25 mins",
                "calories": 330,
                "protein": "11g",
                "description": "Aromatic long-grain rice tossed with roasted cumin, green peas, and mild whole spices.",
                "ingredients_used": ["rice", "peas" if "peas" in text else "onion"],
                "additional_needed": ["cumin seeds", "cloves", "bay leaf", "ghee" if not is_vegan else "oil"],
                "tags": ["Clean Carbohydrates", "High Energy", "Comfort"],
                "benefits": "Replenishes glycogen stores and powers your physical and cognitive activities throughout the day.",
                "instructions": [
                    "Rinse rice and soak for 15 minutes.",
                    "In a pot, warm ghee/oil and crackle cumin seeds, cloves, and bay leaf.",
                    "Add green peas, rice, water, and salt; cover and cook on low heat until fluffy."
                ]
            })

            recipes.append({
                "id": str(uuid.uuid4())[:8],
                "title": "Methi Thepla with Spiced Curd",
                "meal_type": "SNACK / MEAL · VITALITY",
                "diet": "Vegetarian",
                "prep_time": "20 mins",
                "calories": 280,
                "protein": "9g",
                "description": "Traditional Gujarati flatbreads infused with fresh fenugreek greens, sesame seeds, and ajwain.",
                "ingredients_used": ["methi" if "methi" in text else "greens", "flour"],
                "additional_needed": ["besan", "ajwain", "sesame seeds", "curd"],
                "tags": ["Iron Rich", "Portable Energy", "Ayurvedic"],
                "benefits": "Fenugreek supports metabolic regulation while sesame seeds provide healthy calcium.",
                "instructions": [
                    "Knead whole wheat flour, 2 tbsp besan, chopped fenugreek leaves, ajwain, sesame seeds, and salt into a soft dough.",
                    "Roll into thin round flatbreads.",
                    "Cook on hot tawa applying light oil on both sides until golden spots appear."
                ]
            })

        # D. DEFAULT: BALANCED EVERYDAY NUTRITION
        else:
            recipes.append({
                "id": str(uuid.uuid4())[:8],
                "title": "Tadkewali Moong Dal Khichdi",
                "meal_type": "LUNCH · BALANCED",
                "diet": meal_diet,
                "prep_time": "25 mins",
                "calories": 320,
                "protein": "14g",
                "description": "The quintessential Indian comfort bowl combining yellow lentils, rice, and gentle spices for wholesome nourishment.",
                "ingredients_used": ["rice", "dal"],
                "additional_needed": ["jeera", "hing", "ginger", "ghee" if not is_vegan else "oil"],
                "tags": ["Balanced Nutrition", "One Pot", "Ayurvedic Classic"],
                "benefits": "Complete amino acid profile from dal + rice synergy with minimal oil.",
                "instructions": [
                    "Rinse equal parts rice and yellow moong dal together.",
                    "Temper cumin seeds, a pinch of hing, and ginger in a pressure cooker.",
                    "Add dal, rice, 4 cups water, and salt; cook for 4 whistles.",
                    "Top with fresh coriander and serve warm with raita or pickle."
                ]
            })

            if "paneer" in text and not is_vegan:
                recipes.append({
                    "id": str(uuid.uuid4())[:8],
                    "title": "Homestyle Palak Paneer",
                    "meal_type": "DINNER · BALANCED",
                    "diet": "Vegetarian",
                    "prep_time": "22 mins",
                    "calories": 310,
                    "protein": "17g",
                    "description": "Pureed spinach curry simmered with fresh paneer cubes and mild cumin-garlic tadka.",
                    "ingredients_used": ["spinach", "paneer"],
                    "additional_needed": ["onion", "garlic", "ginger", "garam masala"],
                    "tags": ["Balanced Diet", "High Protein", "Iron Rich"],
                    "benefits": "Rich in vitamins A & C from spinach paired with bone-strengthening dairy calcium.",
                    "instructions": [
                        "Blanch washed spinach in boiling water for 2 mins, then puree smooth.",
                        "Saute diced onions, garlic, and ginger until fragrant.",
                        "Add spinach puree, paneer cubes, and salt; simmer for 5 mins."
                    ]
                })
            else:
                recipes.append({
                    "id": str(uuid.uuid4())[:8],
                    "title": "Homestyle Jeera Aloo & Methi Sabzi",
                    "meal_type": "DINNER · BALANCED",
                    "diet": "Vegan",
                    "prep_time": "20 mins",
                    "calories": 240,
                    "protein": "6g",
                    "description": "Boiled potatoes tossed with roasted cumin seeds, fresh fenugreek greens, and turmeric.",
                    "ingredients_used": ["potato", "methi" if "methi" in text else "jeera"],
                    "additional_needed": ["cumin seeds", "coriander powder", "amchur"],
                    "tags": ["Balanced", "Homestyle", "Gut Friendly"],
                    "benefits": "Resistant starch from cooked potatoes feeds healthy gut microbiome.",
                    "instructions": [
                        "Boil and cube potatoes into bite-sized pieces.",
                        "Heat 1 tsp oil, crackle cumin seeds, and add ginger.",
                        "Toss potatoes with dry spices and cook until lightly crisp on the edges."
                    ]
                })

            recipes.append({
                "id": str(uuid.uuid4())[:8],
                "title": "Chatpata Kala Chana Salad",
                "meal_type": "SNACK · BALANCED",
                "diet": "Vegan",
                "prep_time": "10 mins",
                "calories": 220,
                "protein": "12g",
                "description": "Boiled black chickpeas tossed with crunchy cucumber, tomato, chaat masala, and fresh lemon juice.",
                "ingredients_used": ["kala chana", "onion", "tomato"],
                "additional_needed": ["lemon", "chaat masala", "coriander"],
                "tags": ["Balanced Snack", "High Fibre", "Plant Based"],
                "benefits": "Low glycemic index snack that provides sustained afternoon stamina.",
                "instructions": [
                    "Take 1 cup boiled chickpeas in a bowl.",
                    "Add diced tomatoes, onions, cucumber, and coriander.",
                    "Toss with lemon juice and chaat masala."
                ]
            })

        return recipes[:3]

    def _call_groq_for_workouts(self, goal: str, time_minutes: int) -> Dict[str, Any]:
        """Calls Groq API to generate an authentic Indian yoga or movement routine."""
        prompt = f"""
You are a classical Indian Yoga Guru and physical movement coach for 'Wellvian'.
Generate an authentic {time_minutes}-minute Indian yoga / movement session for the goal: '{goal}'.
Include classical asanas, pranayama, or traditional Indian exercises (e.g. Surya Namaskar, Dand, Baithaks, Balasana, Anulom Vilom).

Respond strictly with valid JSON conforming to this structure:
{{
  "title": "Routine Title (e.g. 15-Minute Morning Surya Namaskar Flow)",
  "type": "Classical Yoga & Mobility",
  "duration": "{time_minutes} mins",
  "difficulty": "All Levels",
  "calories": "~{time_minutes * 5} kcal",
  "focus": "Spine, Hips & Breath",
  "description": "2-line engaging overview of this session.",
  "exercises": [
    {{
      "name": "Surya Namaskar (Sun Salutations)",
      "duration": "5 mins",
      "cues": "Step-by-step posture alignment cues and breath rhythm.",
      "rest": "30s rest"
    }}
  ],
  "routine_tip": "One mindful Ayurvedic breathing or posture tip."
}}
"""
        completion = self.groq_client.chat.completions.create(
            messages=[
                {"role": "system", "content": "You are a master Indian Yoga teacher. Output strictly valid JSON."},
                {"role": "user", "content": prompt}
            ],
            model=self.model,
            temperature=0.3,
            response_format={"type": "json_object"}
        )
        content = completion.choices[0].message.content
        return json.loads(content)

    def get_workout_recommendations(self, goal: str, time_minutes: int = 20) -> Dict[str, Any]:
        """Provides authentic Indian Yoga and movement routines with structured steps and exercises."""
        goal = goal.lower()
        time_minutes = max(10, min(60, int(time_minutes)))

        if self.groq_client:
            try:
                groq_workout = self._call_groq_for_workouts(goal, time_minutes)
                if groq_workout and groq_workout.get("exercises"):
                    groq_workout["success"] = True
                    groq_workout["source"] = "groq_ai"
                    return groq_workout
            except Exception as e:
                print(f"[Notice] Groq workout generation skipped/failed ({e}). Using Smart Yoga Engine.")

        routines_db = {
            "strength": {
                "title": "Dand-Baithak & Core Power",
                "type": "Indian Calisthenics & Strength",
                "difficulty": "Moderate",
                "calories": f"~{time_minutes * 7} kcal",
                "focus": "Full Body, Legs, Upper Body & Core",
                "description": "Traditional Indian bodyweight conditioning combining squats, hindu push-ups, and core holds.",
                "exercises": [
                    {
                        "name": "Baithaks (Traditional Indian Deep Squats)",
                        "duration": "3 Sets × 15 Reps",
                        "cues": "Stand shoulder-width apart. Inhale as you descend deeply into a full squat with arms extending, exhale as you power up.",
                        "rest": "30s rest"
                    },
                    {
                        "name": "Surya Dand (Hindu Push-ups / Diving Pose)",
                        "duration": "3 Sets × 8-10 Reps",
                        "cues": "Start in downward dog, swoop your chest down close to the floor between your hands, then press into cobra.",
                        "rest": "45s rest"
                    },
                    {
                        "name": "Navasana (Boat Pose Core Hold)",
                        "duration": "3 Sets × 30-40 Secs",
                        "cues": "Sit tall on sitting bones, lift legs at 45 degrees, extend arms parallel to floor. Keep chest lifted.",
                        "rest": "30s rest"
                    },
                    {
                        "name": "Setu Bandhasana (Bridge Pose Glute Drive)",
                        "duration": "3 Sets × 15 Reps",
                        "cues": "Lie on back, feet flat. Drive hips upward squeezing glutes at top for 2 seconds.",
                        "rest": "30s rest"
                    }
                ],
                "tip": "Focus on deliberate, controlled breathing rather than rushing through the movements."
            },
            "flexibility": {
                "title": "Classic Hatha Yoga & Spine Mobility",
                "type": "Hatha Yoga & Flexibility",
                "difficulty": "All Levels",
                "calories": f"~{time_minutes * 4} kcal",
                "focus": "Hamstrings, Hip Openers & Spinal Decompression",
                "description": "A restorative sequence designed to open tight hips, lengthen the spine, and improve posture.",
                "exercises": [
                    {
                        "name": "Surya Namaskar (Sun Salutation Flow)",
                        "duration": "5 Smooth Cycles",
                        "cues": "Flow through the 12 classic postures synchronizing inhalation and exhalation with every transition.",
                        "rest": "30s rest"
                    },
                    {
                        "name": "Anjaneyasana (Low Lunge Hip Stretch)",
                        "duration": "45 Secs per side",
                        "cues": "Step one foot forward into a deep lunge, drop back knee, reach arms toward ceiling to open hip flexors.",
                        "rest": "15s rest"
                    },
                    {
                        "name": "Paschimottanasana (Seated Forward Fold)",
                        "duration": "60 Secs hold",
                        "cues": "Sit with legs straight, inhale lengthen spine, exhale hinge from hips reaching for toes. Breathe deeply.",
                        "rest": "20s rest"
                    },
                    {
                        "name": "Bhujangasana to Balasana (Cobra to Child's Pose)",
                        "duration": "3 Minutes gentle alternating",
                        "cues": "Gently arch upper back into cobra, then press hips back over heels to rest in child's pose.",
                        "rest": "No rest"
                    }
                ],
                "tip": "Never force a stretch — allow your exhales to naturally relax you into deeper flexibility."
            },
            "stress_relief": {
                "title": "Pranayama & Nervous System Reset",
                "type": "Restorative Yoga & Breathwork",
                "difficulty": "Gentle",
                "calories": f"~{time_minutes * 3} kcal",
                "focus": "Vagus Nerve Activation & Mental Calm",
                "description": "Deep diaphragmatic breathing combined with soothing floor stretches to lower cortisol and induce tranquility.",
                "exercises": [
                    {
                        "name": "Anulom Vilom (Alternate Nostril Breathing)",
                        "duration": "5 Minutes",
                        "cues": "Close right nostril with thumb, inhale left for 4 counts. Close left, exhale right for 4 counts. Repeat smoothly.",
                        "rest": "Continuous"
                    },
                    {
                        "name": "Balasana with Arm Extension (Child's Pose)",
                        "duration": "3 Minutes hold",
                        "cues": "Widen knees, big toes touching. Sink forehead to floor and walk fingertips forward.",
                        "rest": "15s rest"
                    },
                    {
                        "name": "Supta Matsyendrasana (Supine Spinal Twist)",
                        "duration": "2 Minutes per side",
                        "cues": "Lie on back, hug right knee to chest, drape it across to the left while gazing right. Surrender into the twist.",
                        "rest": "15s rest"
                    },
                    {
                        "name": "Viparita Karani (Legs-Up-The-Wall Pose)",
                        "duration": "5 Minutes",
                        "cues": "Rest sitting bones against wall, legs straight up wall, arms relaxed by sides with palms facing ceiling.",
                        "rest": "Complete stillness"
                    }
                ],
                "tip": "Dim the room lights and close your eyes to allow your parasympathetic nervous system to take over."
            },
            "weight_loss": {
                "title": "High-Energy Agni Flow",
                "type": "Dynamic Yoga & Cardio Conditioning",
                "difficulty": "Moderate / Active",
                "calories": f"~{time_minutes * 8} kcal",
                "focus": "Metabolic Fire, Cardio Stamina & Fat Burning",
                "description": "Fast-paced rhythmic movement targeting core temperature elevation and full-body cardio conditioning.",
                "exercises": [
                    {
                        "name": "Brisk Dynamic Surya Namaskar",
                        "duration": "8 Rhythmic Rounds",
                        "cues": "Keep a steady, aerobic pace through each sun salutation to ignite internal metabolic heat (Agni).",
                        "rest": "45s rest"
                    },
                    {
                        "name": "Utkatasana (Fierce Chair Pose Pulses)",
                        "duration": "3 Sets × 30 Secs",
                        "cues": "Sit deeply as if in an invisible chair, arms reaching high, pulsing thighs gently for 30 seconds.",
                        "rest": "30s rest"
                    },
                    {
                        "name": "Virabhadrasana II into Extended Side Angle",
                        "duration": "45 Secs per side",
                        "cues": "Deep wide stance, front knee bent 90 degrees. Transition smoothly between Warrior II and side angle stretch.",
                        "rest": "20s rest"
                    },
                    {
                        "name": "Mountain Climber Core Intervals",
                        "duration": "3 Sets × 30 Secs",
                        "cues": "High plank position, drive knees rhythmically toward chest keeping core braced and hips level.",
                        "rest": "30s rest"
                    }
                ],
                "tip": "Keep water nearby and take small sips. Stay consistent with your breathing."
            },
            "energy": {
                "title": "Morning Prana Vitality Awakening",
                "type": "Energising Yoga Flow",
                "difficulty": "All Levels",
                "calories": f"~{time_minutes * 6} kcal",
                "focus": "Endorphin Boost, Posture & Awakening",
                "description": "Designed to shake off morning grogginess, oxygenate the bloodstream, and build natural alertness.",
                "exercises": [
                    {
                        "name": "Kapalbhati Pranayama (Skull Shining Breath)",
                        "duration": "3 Rounds × 30 Active Exhalations",
                        "cues": "Sit tall. Make short, active, rhythmic exhalations by pumping abdomen inward. Inhalation is passive.",
                        "rest": "30s normal breathing between rounds"
                    },
                    {
                        "name": "Tadasana into Urdhva Hastasana (Full Body Stretch)",
                        "duration": "2 Minutes",
                        "cues": "Interlace fingers, flip palms toward ceiling, press into balls of feet and stretch skyward.",
                        "rest": "15s rest"
                    },
                    {
                        "name": "Trikonasana (Triangle Pose)",
                        "duration": "45 Secs per side",
                        "cues": "Wide stance, reach forward and down towards shin or floor, open chest, gaze up at top thumb.",
                        "rest": "15s rest"
                    },
                    {
                        "name": "Standing Dynamic Torso Twists with Arm Swings",
                        "duration": "2 Minutes",
                        "cues": "Soft knees, swing arms loosely from side to side letting momentum release tension from the ribcage.",
                        "rest": "Gentle recovery"
                    }
                ],
                "tip": "Best performed before breakfast or with your morning herbal tea."
            }
        }

        routine = routines_db.get(goal, routines_db["flexibility"])

        return {
            "success": True,
            "title": routine["title"],
            "type": routine["type"],
            "duration": f"{time_minutes} mins",
            "difficulty": routine["difficulty"],
            "calories": routine["calories"],
            "focus": routine["focus"],
            "description": routine["description"],
            "exercises": routine["exercises"],
            "routine_tip": routine["tip"],
        }

    def estimate_food_nutrition(self, food_name: str) -> Dict[str, Any]:
        """Estimates calories, protein, carbs, fats, and dietary fibre (g) using Groq AI with Indian food fallback."""
        clean_name = (food_name or "").strip()
        if self.groq_client:
            try:
                prompt = f"""
Estimate the nutritional values for one typical serving of this Indian or everyday food item: "{clean_name}".
Respond strictly with valid JSON containing integer values only:
{{
  "calories": 280,
  "protein": 10,
  "carbs": 42,
  "fats": 7,
  "fibre": 6
}}
"""
                completion = self.groq_client.chat.completions.create(
                    messages=[
                        {"role": "system", "content": "You are a clinical Indian nutritionist. Output strictly valid JSON with integer nutrition estimates."},
                        {"role": "user", "content": prompt}
                    ],
                    model=self.model,
                    temperature=0.1,
                    response_format={"type": "json_object"}
                )
                parsed = json.loads(completion.choices[0].message.content)
                return {
                    "success": True,
                    "source": "groq_ai",
                    "food_name": clean_name,
                    "calories": max(10, int(round(float(parsed.get("calories", 220))))),
                    "protein": max(0, int(round(float(parsed.get("protein", 8))))),
                    "carbs": max(0, int(round(float(parsed.get("carbs", 32))))),
                    "fats": max(0, int(round(float(parsed.get("fats", 6))))),
                    "fibre": max(0, int(round(float(parsed.get("fibre", 5))))),
                }
            except Exception as e:
                print(f"[Notice] Groq food estimate failed ({e}). Using lookup fallback.")

        # Smart Indian food lookup fallback
        lower = clean_name.lower()
        presets = [
            (["ragi", "mudde", "rotti"], (260, 9, 46, 4, 8)),
            (["dosa", "idli", "pesarattu"], (240, 9, 40, 5, 5)),
            (["paneer", "palak"], (340, 18, 16, 20, 4)),
            (["dal", "khichdi", "sambar", "chana", "rajma"], (280, 13, 44, 5, 8)),
            (["egg", "omelette", "bhurji"], (210, 14, 4, 15, 1)),
            (["oats", "poha", "upma"], (230, 7, 38, 5, 5)),
            (["roti", "chapati", "phulka"], (120, 4, 22, 2, 3)),
            (["salad", "fruit", "sprouts"], (140, 6, 24, 2, 6)),
        ]
        cal, pro, carb, fat, fib = (220, 8, 30, 6, 4)
        for kws, vals in presets:
            if any(k in lower for k in kws):
                cal, pro, carb, fat, fib = vals
                break

        return {
            "success": True,
            "source": "smart_engine_fallback",
            "food_name": clean_name,
            "calories": cal,
            "protein": pro,
            "carbs": carb,
            "fats": fat,
            "fibre": fib,
        }

ai_service = AIService()
