export type ActivityCategory = "Intellectual" | "Sports" | "Arts";

export interface Activity {
  slug: string;
  name: string;
  category: ActivityCategory;
  description: string;
  schedule: string;
  maxParticipants: number;
  participants: string[];
}

export interface ActivitySummary extends Activity {
  spotsLeft: number;
}

export interface ActionResult {
  ok: boolean;
  status: number;
  message: string;
  activity?: ActivitySummary;
}

const EMAIL_PATTERN = /^[^\s@]+@mergington\.edu$/i;

export function createStarterActivities(): Activity[] {
  return [
    {
      slug: "chess-club",
      name: "Chess Club",
      category: "Intellectual",
      description: "Learn opening strategies, tactical puzzles, and compete in regional chess tournaments.",
      schedule: "Fridays, 3:30 PM - 5:00 PM",
      maxParticipants: 12,
      participants: ["michael@mergington.edu", "daniel@mergington.edu"],
    },
    {
      slug: "programming-class",
      name: "Programming Class",
      category: "Intellectual",
      description: "Build web applications, practice TypeScript, and collaborate on open-source projects.",
      schedule: "Tuesdays and Thursdays, 3:30 PM - 4:30 PM",
      maxParticipants: 20,
      participants: ["emma@mergington.edu", "sophia@mergington.edu"],
    },
    {
      slug: "gym-class",
      name: "Gym Class",
      category: "Sports",
      description: "Stay active with intramural games, conditioning drills, and team fitness challenges.",
      schedule: "Mondays, Wednesdays, Fridays, 2:00 PM - 3:00 PM",
      maxParticipants: 30,
      participants: ["john@mergington.edu", "olivia@mergington.edu"],
    },
  ];
}

export class ActivityStore {
  #activities: Map<string, Activity>;

  constructor(initial: Activity[] = createStarterActivities()) {
    this.#activities = new Map(
      initial.map((item) => [item.slug, { ...item, participants: [...item.participants] }]),
    );
  }

  list(): ActivitySummary[] {
    return Array.from(this.#activities.values()).map((item) => this.#toSummary(item));
  }

  signup(slug: string, rawEmail: string): ActionResult {
    const email = rawEmail.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(email)) {
      return {
        ok: false,
        status: 400,
        message: "Please use a valid @mergington.edu student email address.",
      };
    }
    const activity = this.#activities.get(slug);
    if (!activity) {
      return { ok: false, status: 404, message: "Activity not found." };
    }
    activity.participants.push(email);
    return {
      ok: true,
      status: 200,
      message: `Signed up ${email} for ${activity.name}.`,
      activity: this.#toSummary(activity),
    };
  }

  #toSummary(item: Activity): ActivitySummary {
    return {
      ...item,
      participants: [...item.participants],
      spotsLeft: Math.max(0, item.maxParticipants - item.participants.length),
    };
  }
}
