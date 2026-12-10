// ==========================================================================
// WELLVIAN EXERCISE LIBRARY — 30 Functional Workouts + 20 Classical Yoga Poses
// Includes MET-based Calorie Burn Calculation & Daily Burn Persistence
// ==========================================================================

window.WELLVIAN_EXERCISES = [
    // ==================== 30 FUNCTIONAL WORKOUTS ====================
    {
        id: "w01", name: "Push-Ups", category: "workout", tag: "Strength", focus: "Chest & Triceps",
        difficulty: "Moderate", met: 6.0, defaultSeconds: 45,
        frames: ["../assets/workouts/Pushups/0.jpg", "../assets/workouts/Pushups/1.jpg"],
        cues: "Keep core braced in a straight line. Lower chest close to floor and press up explosively."
    },
    {
        id: "w02", name: "Bodyweight Squats (Baithak)", category: "workout", tag: "Strength", focus: "Quads & Glutes",
        difficulty: "Beginner", met: 5.0, defaultSeconds: 60,
        frames: ["../assets/workouts/Bodyweight_Squat/0.jpg", "../assets/workouts/Bodyweight_Squat/1.jpg"],
        cues: "Feet shoulder-width apart, chest upright. Sit hips back until thighs are parallel to floor."
    },
    {
        id: "w03", name: "Forearm Plank", category: "workout", tag: "Core", focus: "Deep Core & Shoulders",
        difficulty: "Beginner", met: 3.8, defaultSeconds: 45,
        frames: ["../assets/workouts/Plank/0.jpg", "../assets/workouts/Plank/1.jpg"],
        cues: "Elbows directly under shoulders, glutes squeezed, spine neutral without sagging hips."
    },
    {
        id: "w04", name: "Mountain Climbers", category: "workout", tag: "HIIT Cardio", focus: "Full Body & Core",
        difficulty: "Vigorous", met: 8.0, defaultSeconds: 45,
        frames: ["../assets/workouts/Mountain_Climbers/0.jpg", "../assets/workouts/Mountain_Climbers/1.jpg"],
        cues: "Drive knees alternately toward chest from a high plank while keeping hips level."
    },
    {
        id: "w05", name: "Star Jumps", category: "workout", tag: "HIIT Cardio", focus: "Cardio & Legs",
        difficulty: "Vigorous", met: 8.5, defaultSeconds: 45,
        frames: ["../assets/workouts/Star_Jump/0.jpg", "../assets/workouts/Star_Jump/1.jpg"],
        cues: "Squat slightly, explode upward spreading arms and legs wide into a star, land softly."
    },
    {
        id: "w06", name: "Glute Bridge (Setu)", category: "workout", tag: "Strength", focus: "Glutes & Lower Back",
        difficulty: "Beginner", met: 3.8, defaultSeconds: 50,
        frames: ["../assets/workouts/Butt_Lift_Bridge/0.jpg", "../assets/workouts/Butt_Lift_Bridge/1.jpg"],
        cues: "Drive through heels, lift hips until knees-hips-shoulders align, squeeze glutes at peak."
    },
    {
        id: "w07", name: "Walking Lunges", category: "workout", tag: "Strength", focus: "Quads, Hamstrings & Balance",
        difficulty: "Moderate", met: 5.5, defaultSeconds: 60,
        frames: ["../assets/workouts/Bodyweight_Walking_Lunge/0.jpg", "../assets/workouts/Bodyweight_Walking_Lunge/1.jpg"],
        cues: "Step forward cleanly, lower back knee toward floor at 90 degrees, push off front heel."
    },
    {
        id: "w08", name: "Bicycle Crunches (Air Bike)", category: "workout", tag: "Core", focus: "Obliques & Rectus Abdominis",
        difficulty: "Moderate", met: 5.0, defaultSeconds: 45,
        frames: ["../assets/workouts/Air_Bike/0.jpg", "../assets/workouts/Air_Bike/1.jpg"],
        cues: "Rotate opposite shoulder toward raised knee while extending the other leg smoothly."
    },
    {
        id: "w09", name: "Russian Twists", category: "workout", tag: "Core", focus: "Obliques & Rotational Core",
        difficulty: "Moderate", met: 4.5, defaultSeconds: 45,
        frames: ["../assets/workouts/Russian_Twist/0.jpg", "../assets/workouts/Russian_Twist/1.jpg"],
        cues: "Lean back 45 degrees with spine tall, rotate torso side to side deliberately."
    },
    {
        id: "w10", name: "Bench / Chair Dips", category: "workout", tag: "Strength", focus: "Triceps & Front Shoulders",
        difficulty: "Beginner", met: 4.5, defaultSeconds: 45,
        frames: ["../assets/workouts/Bench_Dips/0.jpg", "../assets/workouts/Bench_Dips/1.jpg"],
        cues: "Keep hips close to bench edge, lower elbows to 90 degrees, press smoothly back up."
    },
    {
        id: "w11", name: "Decline Push-Ups", category: "workout", tag: "Strength", focus: "Upper Chest & Shoulders",
        difficulty: "Vigorous", met: 6.5, defaultSeconds: 45,
        frames: ["../assets/workouts/Decline_Push-Up/0.jpg", "../assets/workouts/Decline_Push-Up/1.jpg"],
        cues: "Elevate feet on a sturdy step, maintain tight core, lower chest under control."
    },
    {
        id: "w12", name: "Incline Push-Ups", category: "workout", tag: "Strength", focus: "Lower Chest & Core",
        difficulty: "Beginner", met: 4.5, defaultSeconds: 45,
        frames: ["../assets/workouts/Incline_Push-Up/0.jpg", "../assets/workouts/Incline_Push-Up/1.jpg"],
        cues: "Hands on elevated surface, keep body straight, lower chest toward edge and press."
    },
    {
        id: "w13", name: "Side Plank Bridge", category: "workout", tag: "Core", focus: "Lateral Core & Hip Stability",
        difficulty: "Moderate", met: 4.0, defaultSeconds: 40,
        frames: ["../assets/workouts/Side_Bridge/0.jpg", "../assets/workouts/Side_Bridge/1.jpg"],
        cues: "Stack feet or stagger them, lift hips high in a straight lateral line, switch sides halfway."
    },
    {
        id: "w14", name: "Flutter Kicks", category: "workout", tag: "Core", focus: "Lower Abs & Hip Flexors",
        difficulty: "Moderate", met: 5.0, defaultSeconds: 45,
        frames: ["../assets/workouts/Flutter_Kicks/0.jpg", "../assets/workouts/Flutter_Kicks/1.jpg"],
        cues: "Press lower back flat into mat, keep legs straight and alternate brisk small kicks."
    },
    {
        id: "w15", name: "Seated Leg Pull-Ins", category: "workout", tag: "Core", focus: "Lower Abdominals",
        difficulty: "Beginner", met: 4.2, defaultSeconds: 45,
        frames: ["../assets/workouts/Leg_Pull-In/0.jpg", "../assets/workouts/Leg_Pull-In/1.jpg"],
        cues: "Balance on sit bones, draw knees toward chest while leaning torso back slightly."
    },
    {
        id: "w16", name: "Standing Calf Raises", category: "workout", tag: "Strength", focus: "Calves & Ankle Stability",
        difficulty: "Beginner", met: 3.5, defaultSeconds: 60,
        frames: ["../assets/workouts/Standing_Calf_Raises/0.jpg", "../assets/workouts/Standing_Calf_Raises/1.jpg"],
        cues: "Rise onto balls of feet with a 1-second pause at top, lower heels slowly."
    },
    {
        id: "w17", name: "Superman Back Extension", category: "workout", tag: "Strength", focus: "Lower Back & Posture",
        difficulty: "Beginner", met: 3.5, defaultSeconds: 45,
        frames: ["../assets/workouts/Superman/0.jpg", "../assets/workouts/Superman/1.jpg"],
        cues: "Lie face down, lift chest and thighs gently off the floor simultaneously, hold 2 seconds."
    },
    {
        id: "w18", name: "Inchworm Walkouts", category: "workout", tag: "Mobility & Core", focus: "Hamstrings, Shoulders & Core",
        difficulty: "Moderate", met: 5.5, defaultSeconds: 50,
        frames: ["../assets/workouts/Inchworm/0.jpg", "../assets/workouts/Inchworm/1.jpg"],
        cues: "Hinge at hips to touch floor, walk hands out to high plank, walk feet or hands back."
    },
    {
        id: "w19", name: "Frog Hops", category: "workout", tag: "HIIT Cardio", focus: "Explosive Legs & Cardio",
        difficulty: "Vigorous", met: 8.0, defaultSeconds: 40,
        frames: ["../assets/workouts/Frog_Hops/0.jpg", "../assets/workouts/Frog_Hops/1.jpg"],
        cues: "Drop into wide squat, touch floor, spring forward/upward lightly and absorb landing."
    },
    {
        id: "w20", name: "Elbow-to-Knee Crunches", category: "workout", tag: "Core", focus: "Obliques & Upper Abs",
        difficulty: "Beginner", met: 4.5, defaultSeconds: 45,
        frames: ["../assets/workouts/Elbow_to_Knee/0.jpg", "../assets/workouts/Elbow_to_Knee/1.jpg"],
        cues: "Keep chin tucked neutrally, curl shoulder blade up to meet opposite knee."
    },
    {
        id: "w21", name: "Alternate Heel Touchers", category: "workout", tag: "Core", focus: "Side Obliques",
        difficulty: "Beginner", met: 3.8, defaultSeconds: 45,
        frames: ["../assets/workouts/Alternate_Heel_Touchers/0.jpg", "../assets/workouts/Alternate_Heel_Touchers/1.jpg"],
        cues: "Shoulders slightly lifted off mat, reach side to side tapping left and right heels."
    },
    {
        id: "w22", name: "Cocoon Tuck Crunches", category: "workout", tag: "Core", focus: "Full Abdominal Wall",
        difficulty: "Moderate", met: 5.0, defaultSeconds: 45,
        frames: ["../assets/workouts/Cocoons/0.jpg", "../assets/workouts/Cocoons/1.jpg"],
        cues: "Extend arms and legs long, then curl knees and elbows together smoothly."
    },
    {
        id: "w23", name: "Abdominal Crunches", category: "workout", tag: "Core", focus: "Upper Abdominals",
        difficulty: "Beginner", met: 3.8, defaultSeconds: 45,
        frames: ["../assets/workouts/Crunches/0.jpg", "../assets/workouts/Crunches/1.jpg"],
        cues: "Exhale as you lift shoulder blades off mat using core tension rather than neck pull."
    },
    {
        id: "w24", name: "Cross-Body Crunches", category: "workout", tag: "Core", focus: "Obliques",
        difficulty: "Beginner", met: 4.2, defaultSeconds: 45,
        frames: ["../assets/workouts/Cross-Body_Crunch/0.jpg", "../assets/workouts/Cross-Body_Crunch/1.jpg"],
        cues: "Rotate ribcage diagonally toward opposite knee with controlled tempo."
    },
    {
        id: "w25", name: "Split Lunge Jumps", category: "workout", tag: "HIIT Cardio", focus: "Power, Quads & Cardio",
        difficulty: "Vigorous", met: 8.5, defaultSeconds: 40,
        frames: ["../assets/workouts/Split_Jump/0.jpg", "../assets/workouts/Split_Jump/1.jpg"],
        cues: "Jump explosively from lunge position, switch legs mid-air, land softly into next lunge."
    },
    {
        id: "w26", name: "Scissor Kicks", category: "workout", tag: "Core", focus: "Lower Abs & Hip Control",
        difficulty: "Moderate", met: 4.8, defaultSeconds: 45,
        frames: ["../assets/workouts/Scissor_Kick/0.jpg", "../assets/workouts/Scissor_Kick/1.jpg"],
        cues: "Cross straight legs alternately over each other 6 inches above the floor."
    },
    {
        id: "w27", name: "Bent-Knee Hip Raises", category: "workout", tag: "Core", focus: "Lower Abs",
        difficulty: "Beginner", met: 4.0, defaultSeconds: 45,
        frames: ["../assets/workouts/Bent-Knee_Hip_Raise/0.jpg", "../assets/workouts/Bent-Knee_Hip_Raise/1.jpg"],
        cues: "Curl pelvis slightly off the floor using lower abs, avoid swinging momentum."
    },
    {
        id: "w28", name: "Body-Ups (Plank to Press)", category: "workout", tag: "Strength", focus: "Triceps, Shoulders & Core",
        difficulty: "Moderate", met: 5.8, defaultSeconds: 45,
        frames: ["../assets/workouts/Body-Up/0.jpg", "../assets/workouts/Body-Up/1.jpg"],
        cues: "Transition from forearm plank up to high plank one arm at a time with minimal hip sway."
    },
    {
        id: "w29", name: "Dynamic Arm Circles", category: "workout", tag: "Warmup & Mobility", focus: "Shoulders & Upper Back",
        difficulty: "Beginner", met: 3.0, defaultSeconds: 60,
        frames: ["../assets/workouts/Arm_Circles/0.jpg", "../assets/workouts/Arm_Circles/1.jpg"],
        cues: "Extend arms at shoulder height, rotate in crisp controlled circles forward then backward."
    },
    {
        id: "w30", name: "Bench / Box Step Jumps", category: "workout", tag: "HIIT Cardio", focus: "Explosive Legs & Conditioning",
        difficulty: "Vigorous", met: 8.0, defaultSeconds: 45,
        frames: ["../assets/workouts/Bench_Jump/0.jpg", "../assets/workouts/Bench_Jump/1.jpg"],
        cues: "Swing arms, jump onto a stable low platform with soft knees, step down safely."
    },

    // ==================== 20 CLASSICAL YOGA & PRANAYAMA ====================
    {
        id: "y01", name: "Surya Namaskar (Sun Salutations)", category: "yoga", tag: "Yoga Flow", focus: "Full Body, Spine & Breath",
        difficulty: "All Levels", met: 3.5, defaultSeconds: 180, breath: "Inhale 4s · Exhale 4s",
        cues: "Flow smoothly through 12 postures synchronizing each inhale and exhale with spinal extension and fold."
    },
    {
        id: "y02", name: "Vajrasana (Thunderbolt Pose)", category: "yoga", tag: "Gut & Digestion", focus: "Digestion & Posture",
        difficulty: "Beginner", met: 1.8, defaultSeconds: 120, breath: "Inhale 4s · Exhale 6s",
        cues: "Kneel comfortably sitting back on heels, spine upright, palms resting on thighs. Ideal post-meal."
    },
    {
        id: "y03", name: "Bhujangasana (Cobra Pose)", category: "yoga", tag: "Spine Mobility", focus: "Chest Opening & Lower Back",
        difficulty: "Beginner", met: 2.5, defaultSeconds: 60, breath: "Inhale 4s · Hold 2s · Exhale 4s",
        cues: "Press tops of feet into mat, elbows tucked to ribs, gently lift chest without straining neck."
    },
    {
        id: "y04", name: "Trikonasana (Triangle Pose)", category: "yoga", tag: "Flexibility", focus: "Side Body, Hamstrings & Hips",
        difficulty: "Beginner", met: 2.5, defaultSeconds: 60, breath: "Inhale 4s · Exhale 4s",
        cues: "Widen stance, extend forward and hinge sideways, stack shoulders cleanly and gaze upward."
    },
    {
        id: "y05", name: "Vrikshasana (Tree Pose)", category: "yoga", tag: "Balance", focus: "Focus, Ankles & Core",
        difficulty: "Beginner", met: 2.2, defaultSeconds: 60, breath: "Steady 4s · 4s",
        cues: "Anchor standing foot, place opposite sole on calf or inner thigh (avoid knee), palms at heart."
    },
    {
        id: "y06", name: "Balasana (Child's Pose)", category: "yoga", tag: "Restorative", focus: "Lower Back & Nervous System",
        difficulty: "Beginner", met: 1.5, defaultSeconds: 90, breath: "Inhale 4s · Exhale 6s",
        cues: "Knees wide, hips resting toward heels, forehead softened onto mat, breathe into back ribs."
    },
    {
        id: "y07", name: "Adho Mukha Svanasana (Downward Dog)", category: "yoga", tag: "Full Body Stretch", focus: "Hamstrings, Calves & Shoulders",
        difficulty: "Beginner", met: 2.8, defaultSeconds: 60, breath: "Inhale 4s · Exhale 4s",
        cues: "Spread fingers wide, push hips high and back into an inverted V, lengthen spine."
    },
    {
        id: "y08", name: "Setu Bandhasana (Yoga Bridge)", category: "yoga", tag: "Spine & Thyroid", focus: "Glutes, Chest & Spine",
        difficulty: "Beginner", met: 2.5, defaultSeconds: 60, breath: "Inhale 4s · Exhale 4s",
        cues: "Feet hip-width apart, lift hips smoothly while keeping knees parallel and chest open."
    },
    {
        id: "y09", name: "Paschimottanasana (Seated Forward Fold)", category: "yoga", tag: "Flexibility", focus: "Hamstrings & Calm Mind",
        difficulty: "Moderate", met: 2.2, defaultSeconds: 75, breath: "Inhale 4s · Exhale 6s",
        cues: "Sit tall, hinge from hip creases rather than rounding lower back, reach toward shins or feet."
    },
    {
        id: "y10", name: "Navasana (Boat Pose)", category: "yoga", tag: "Core Yoga", focus: "Deep Core & Hip Flexors",
        difficulty: "Moderate", met: 3.2, defaultSeconds: 45, breath: "Steady 3s · 3s",
        cues: "Balance on sit bones, lift chest and shins parallel to floor, arms extended forward."
    },
    {
        id: "y11", name: "Ardha Matsyendrasana (Spinal Twist)", category: "yoga", tag: "Detox & Mobility", focus: "Thoracic Spine & Digestion",
        difficulty: "Beginner", met: 2.2, defaultSeconds: 60, breath: "Inhale tall · Exhale twist",
        cues: "Lengthen spine on each inhale, gently deepen twist from the mid-back on each exhale."
    },
    {
        id: "y12", name: "Dhanurasana (Bow Pose)", category: "yoga", tag: "Backbend", focus: "Shoulders, Quads & Spine",
        difficulty: "Moderate", met: 2.8, defaultSeconds: 45, breath: "Steady deep belly breath",
        cues: "Hold ankles from behind, kick gently into hands to lift chest and thighs off mat."
    },
    {
        id: "y13", name: "Ustrasana (Camel Pose)", category: "yoga", tag: "Heart Opener", focus: "Chest, Hip Flexors & Posture",
        difficulty: "Moderate", met: 2.6, defaultSeconds: 45, breath: "Inhale 4s · Exhale 4s",
        cues: "Kneel hip-width apart, support lower back or reach heels while pressing hips forward."
    },
    {
        id: "y14", name: "Marjaryasana-Bitilasana (Cat-Cow)", category: "yoga", tag: "Spine Mobility", focus: "Neck, Spine & Warmup",
        difficulty: "Beginner", met: 2.0, defaultSeconds: 60, breath: "Inhale Cow · Exhale Cat",
        cues: "On all fours, arch spine looking forward on inhale; round back tucking chin on exhale."
    },
    {
        id: "y15", name: "Halasana (Plow Pose)", category: "yoga", tag: "Inversion", focus: "Upper Back, Neck & Calm",
        difficulty: "Moderate", met: 2.5, defaultSeconds: 45, breath: "Slow nasal breathing",
        cues: "From shoulder-supported lift, lower toes overhead toward floor keeping neck relaxed."
    },
    {
        id: "y16", name: "Baddha Konasana (Butterfly Pose)", category: "yoga", tag: "Hip Mobility", focus: "Inner Thighs & Pelvis",
        difficulty: "Beginner", met: 1.8, defaultSeconds: 75, breath: "Inhale 4s · Exhale 6s",
        cues: "Bring soles of feet together, sit tall on sit bones, let knees soften toward floor."
    },
    {
        id: "y17", name: "Anulom Vilom (Alternate Nostril)", category: "yoga", tag: "Pranayama", focus: "Vagus Nerve & Mental Clarity",
        difficulty: "Beginner", met: 1.4, defaultSeconds: 180, breath: "Inhale 4s · Hold 4s · Exhale 6s",
        cues: "Close right nostril with thumb, inhale left 4s; close left, exhale right 6s; alternate calmly."
    },
    {
        id: "y18", name: "Kapalbhati (Breath of Fire)", category: "yoga", tag: "Pranayama", focus: "Metabolism & Core Activation",
        difficulty: "Moderate", met: 2.5, defaultSeconds: 60, breath: "Active rhythmic exhale",
        cues: "Sit upright, perform crisp passive inhales followed by sharp abdominal-driven exhales."
    },
    {
        id: "y19", name: "Bhramari (Humming Bee Breath)", category: "yoga", tag: "Pranayama", focus: "Stress Relief & Sleep",
        difficulty: "Beginner", met: 1.4, defaultSeconds: 120, breath: "Inhale 4s · Hum Exhale 8s",
        cues: "Gently close ears, inhale deeply through nose, exhale with a soft steady humming vibration."
    },
    {
        id: "y20", name: "Shavasana (Corpse Relaxation)", category: "yoga", tag: "Restorative", focus: "Full Recovery & Parasympathetic Reset",
        difficulty: "Beginner", met: 1.2, defaultSeconds: 180, breath: "Natural effortless breath",
        cues: "Lie flat with palms facing upward, release jaw and shoulders, observe slow natural breath."
    }
];

// ==================== CALORIE BURN & PERSISTENCE HELPERS ====================

window.getUserWeightKg = function () {
    try {
        const raw = localStorage.getItem(`wellvian_settings_${window.getWellvianUserScope()}`);
        if (raw) {
            const parsed = JSON.parse(raw);
            const w = parseFloat(parsed.weight);
            if (!isNaN(w) && w >= 30 && w <= 220) return w;
        }
    } catch (e) {}
    return 65; // Sensible default if user hasn't set weight in Settings
};

window.calculateBurnedCalories = function (met, durationSeconds, weightKg) {
    const w = weightKg || window.getUserWeightKg();
    const hours = Math.max(10, Number(durationSeconds || 45)) / 3600;
    return Math.max(1, Math.round(Number(met || 3.0) * w * hours));
};

window.getWellvianUserScope = function () {
    try {
        const u = JSON.parse(localStorage.getItem("wellvian_user") || "{}");
        return (u.email || "guest").toLowerCase().replace(/[^a-z0-9@._-]/g, "_");
    } catch (e) {
        return "guest";
    }
};

window.getTodayBurnKey = function () {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `wellvian_burn_${window.getWellvianUserScope()}_${yyyy}-${mm}-${dd}`;
};

window.getDailyBurnLog = function () {
    try {
        const raw = localStorage.getItem(window.getTodayBurnKey());
        return raw ? JSON.parse(raw) : [];
    } catch (e) {
        return [];
    }
};

window.logBurnedExercise = function (exercise, durationSeconds) {
    const weightKg = window.getUserWeightKg();
    const kcal = window.calculateBurnedCalories(exercise.met, durationSeconds, weightKg);
    const log = window.getDailyBurnLog();
    const entry = {
        id: `${exercise.id}_${Date.now()}`,
        exerciseId: exercise.id,
        name: exercise.name,
        category: exercise.category,
        durationSeconds: Math.round(durationSeconds),
        caloriesBurned: kcal,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };
    log.unshift(entry);
    localStorage.setItem(window.getTodayBurnKey(), JSON.stringify(log));
    const d = new Date();
    const todayStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    window.wellvianSync?.saveDay(todayStr);
    return entry;
};

window.getDailyBurnSummary = function () {
    const log = window.getDailyBurnLog();
    const totalCalories = log.reduce((sum, item) => sum + (Number(item.caloriesBurned) || 0), 0);
    const totalSeconds = log.reduce((sum, item) => sum + (Number(item.durationSeconds) || 0), 0);
    return {
        count: log.length,
        totalCalories,
        totalMinutes: Math.round(totalSeconds / 60),
        log
    };
};

// ==================== 3D-SHADED MUSCLE ANATOMY SVG ANIMATOR ====================

window.renderMuscleAnatomySVG = function (exercise) {
    const f = `${exercise.focus || ""} ${exercise.tag || ""} ${exercise.name || ""}`.toLowerCase();
    const isChest = /chest|push|tricep|dip|body-up/.test(f);
    const isShoulders = /shoulder|arm|inchworm|plank|cobra|camel|dog/.test(f);
    const isCore = /core|abs|abdominal|oblique|plank|crunch|twist|flutter|scissor|cocoons|boat|navasana|hip/.test(f);
    const isLegs = /quad|glute|calf|calves|squat|lunge|bridge|jump|hop|tree|triangle|warrior/.test(f);
    const isBack = /back|spine|superman|bow|cobra|twist|cat|plow/.test(f);
    const isBreath = exercise.category === "yoga" && /pranayama|breath|anulom|kapalbhati|bhramari|shavasana|restorative/.test(f);

    const activeFill = "url(#muscleGlow)";
    const baseFill = "url(#body3dGrad)";
    const uid = `m_${(exercise.id || "ex").replace(/[^a-zA-Z0-9]/g, "")}`;

    return `
    <svg viewBox="0 0 120 150" class="w-24 h-28 anatomy-figure-anim" role="img" aria-label="3D muscle anatomy target">
        <defs>
            <linearGradient id="${uid}_body" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#94a3b8" stop-opacity="0.38"/>
                <stop offset="50%" stop-color="#64748b" stop-opacity="0.28"/>
                <stop offset="100%" stop-color="#334155" stop-opacity="0.45"/>
            </linearGradient>
            <radialGradient id="${uid}_glow" cx="50%" cy="40%" r="60%">
                <stop offset="0%" stop-color="#34d399"/>
                <stop offset="65%" stop-color="#2a7d6e"/>
                <stop offset="100%" stop-color="#1e5f53"/>
            </radialGradient>
        </defs>

        <!-- Head & Neck -->
        <circle cx="60" cy="18" r="10.5" fill="url(#${uid}_body)" stroke="#64748b" stroke-opacity="0.35" stroke-width="0.8"/>
        <rect x="55" y="28" width="10" height="7" rx="3" fill="url(#${uid}_body)"/>

        <!-- Shoulders / Deltoids -->
        <ellipse cx="38" cy="42" rx="8" ry="6.5" fill="${isShoulders ? `url(#${uid}_glow)` : `url(#${uid}_body)`}" class="${isShoulders ? "muscle-active" : ""}"/>
        <ellipse cx="82" cy="42" rx="8" ry="6.5" fill="${isShoulders ? `url(#${uid}_glow)` : `url(#${uid}_body)`}" class="${isShoulders ? "muscle-active" : ""}"/>

        <!-- Torso Base -->
        <path d="M41 36 L79 36 L74 82 L46 82 Z" fill="url(#${uid}_body)" stroke="#64748b" stroke-opacity="0.25" stroke-width="0.8"/>

        <!-- Chest / Pectorals -->
        <path d="M43 39 Q52 38 59 43 L59 53 Q50 54 43 49 Z" fill="${isChest ? `url(#${uid}_glow)` : `url(#${uid}_body)`}" class="${isChest ? "muscle-active" : ""}"/>
        <path d="M77 39 Q68 38 61 43 L61 53 Q70 54 77 49 Z" fill="${isChest ? `url(#${uid}_glow)` : `url(#${uid}_body)`}" class="${isChest ? "muscle-active" : ""}"/>

        <!-- Breath / Diaphragm Glow for Yoga & Pranayama -->
        ${isBreath ? `<ellipse cx="60" cy="52" rx="13" ry="11" fill="url(#${uid}_glow)" class="muscle-active"/>` : ""}

        <!-- Back / Spine Indicator -->
        ${isBack ? `<rect x="57.5" y="38" width="5" height="38" rx="2.5" fill="url(#${uid}_glow)" class="muscle-active"/>` : ""}

        <!-- Core / Rectus Abdominis & Obliques -->
        <rect x="51" y="55" width="8" height="7" rx="2" fill="${isCore ? `url(#${uid}_glow)` : `url(#${uid}_body)`}" class="${isCore ? "muscle-active" : ""}"/>
        <rect x="61" y="55" width="8" height="7" rx="2" fill="${isCore ? `url(#${uid}_glow)` : `url(#${uid}_body)`}" class="${isCore ? "muscle-active" : ""}"/>
        <rect x="51" y="64" width="8" height="7" rx="2" fill="${isCore ? `url(#${uid}_glow)` : `url(#${uid}_body)`}" class="${isCore ? "muscle-active" : ""}"/>
        <rect x="61" y="64" width="8" height="7" rx="2" fill="${isCore ? `url(#${uid}_glow)` : `url(#${uid}_body)`}" class="${isCore ? "muscle-active" : ""}"/>
        <rect x="52" y="73" width="16" height="6" rx="2.5" fill="${isCore ? `url(#${uid}_glow)` : `url(#${uid}_body)`}" class="${isCore ? "muscle-active" : ""}"/>

        <!-- Arms (Biceps / Triceps / Forearms) -->
        <path d="M33 46 L26 70 L32 72 L39 49 Z" fill="${(isChest || isShoulders) ? `url(#${uid}_glow)` : `url(#${uid}_body)`}" class="${(isChest || isShoulders) ? "muscle-active" : ""}"/>
        <path d="M87 46 L94 70 L88 72 L81 49 Z" fill="${(isChest || isShoulders) ? `url(#${uid}_glow)` : `url(#${uid}_body)`}" class="${(isChest || isShoulders) ? "muscle-active" : ""}"/>
        <path d="M26 71 L22 92 L27 93 L32 73 Z" fill="url(#${uid}_body)"/>
        <path d="M94 71 L98 92 L93 93 L88 73 Z" fill="url(#${uid}_body)"/>

        <!-- Quads & Thighs -->
        <path d="M46 84 L58 84 L56 114 L43 114 Z" fill="${isLegs ? `url(#${uid}_glow)` : `url(#${uid}_body)`}" class="${isLegs ? "muscle-active" : ""}"/>
        <path d="M62 84 L74 84 L77 114 L64 114 Z" fill="${isLegs ? `url(#${uid}_glow)` : `url(#${uid}_body)`}" class="${isLegs ? "muscle-active" : ""}"/>

        <!-- Calves & Lower Legs -->
        <path d="M44 116 L55 116 L52 142 L45 142 Z" fill="${isLegs ? `url(#${uid}_glow)` : `url(#${uid}_body)`}" class="${isLegs ? "muscle-active" : ""}"/>
        <path d="M65 116 L76 116 L75 142 L68 142 Z" fill="${isLegs ? `url(#${uid}_glow)` : `url(#${uid}_body)`}" class="${isLegs ? "muscle-active" : ""}"/>
    </svg>`;
};
