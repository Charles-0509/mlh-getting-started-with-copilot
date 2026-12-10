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

export interface ActivityFilter {
  category?: string;
  q?: string;
}

export interface PortalStats {
  totalActivities: number;
  totalEnrollments: number;
  totalSpotsLeft: number;
}

export interface ActionResult {
  ok: boolean;
  status: number;
  message: string;
  activity?: ActivitySummary;
}

const EMAIL_PATTERN = /^[^\s@]+@mergington\.edu$/i;

export function createDefaultActivities(): Activity[] {
  return [
    {
      slug: "chess-club",
      name: "Chess Club",
      category: "Intellectual",
      description:
        "Learn opening strategies, tactical puzzles, and compete in regional chess tournaments.",
      schedule: "Fridays, 3:30 PM - 5:00 PM",
      maxParticipants: 12,
      participants: ["michael@mergington.edu", "daniel@mergington.edu"],
    },
    {
      slug: "programming-class",
      name: "Programming Class",
      category: "Intellectual",
      description:
        "Build web applications, practice TypeScript, and collaborate on open-source projects.",
      schedule: "Tuesdays and Thursdays, 3:30 PM - 4:30 PM",
      maxParticipants: 20,
      participants: ["emma@mergington.edu", "sophia@mergington.edu"],
    },
    {
      slug: "gym-class",
      name: "Gym Class",
      category: "Sports",
      description:
        "Stay active with intramural games, conditioning drills, and team fitness challenges.",
      schedule: "Mondays, Wednesdays, Fridays, 2:00 PM - 3:00 PM",
      maxParticipants: 30,
      participants: ["john@mergington.edu", "olivia@mergington.edu"],
    },
    {
      slug: "soccer-team",
      name: "Soccer Team",
      category: "Sports",
      description:
        "Join the varsity and junior varsity soccer squads for passing drills and weekend matches.",
      schedule: "Tuesdays and Thursdays, 4:00 PM - 5:30 PM",
      maxParticipants: 22,
      participants: ["lucas@mergington.edu", "mia@mergington.edu"],
    },
    {
      slug: "basketball-club",
      name: "Basketball Club",
      category: "Sports",
      description:
        "Practice shooting mechanics, half-court scrimmages, and inter-school league play.",
      schedule: "Mondays and Wednesdays, 3:45 PM - 5:15 PM",
      maxParticipants: 15,
      participants: ["noah@mergington.edu", "ava@mergington.edu"],
    },
    {
      slug: "art-studio",
      name: "Art Studio",
      category: "Arts",
      description:
        "Explore watercolor, digital illustration, and sculpture with weekly studio critiques.",
      schedule: "Wednesdays, 3:30 PM - 5:00 PM",
      maxParticipants: 16,
      participants: ["amelia@mergington.edu", "harper@mergington.edu"],
    },
    {
      slug: "drama-society",
      name: "Drama Society",
      category: "Arts",
      description:
        "Rehearse stage productions, improvisation workshops, and lighting/set design.",
      schedule: "Thursdays, 3:30 PM - 5:30 PM",
      maxParticipants: 18,
      participants: ["evelyn@mergington.edu", "logan@mergington.edu"],
    },
    {
      slug: "math-olympiad",
      name: "Math Olympiad",
      category: "Intellectual",
      description:
        "Tackle combinatorics, number theory, and AMC/AIME problem sets as a team.",
      schedule: "Mondays, 3:30 PM - 4:45 PM",
      maxParticipants: 14,
      participants: ["ethan@mergington.edu", "chloe@mergington.edu"],
    },
    {
      slug: "debate-team",
      name: "Debate Team",
      category: "Intellectual",
      description:
        "Sharpen persuasive rhetoric, policy research, and parliamentary debate skills.",
      schedule: "Fridays, 3:30 PM - 5:00 PM",
      maxParticipants: 16,
      participants: ["grace@mergington.edu", "henry@mergington.edu"],
    },
  ];
}

export class ActivityStore {
  #activities: Map<string, Activity>;

  constructor(initial: Activity[] = createDefaultActivities()) {
    this.#activities = new Map(
      initial.map((item) => [item.slug, { ...item, participants: [...item.participants] }]),
    );
  }

  list(filter: ActivityFilter = {}): ActivitySummary[] {
    const category = filter.category?.trim().toLowerCase();
    const query = filter.q?.trim().toLowerCase();

    return Array.from(this.#activities.values())
      .filter((item) => {
        if (category && category !== "all" && item.category.toLowerCase() !== category) {
          return false;
        }
        if (query) {
          const haystack = `${item.name} ${item.description} ${item.schedule} ${item.category}`.toLowerCase();
          if (!haystack.includes(query)) return false;
        }
        return true;
      })
      .map((item) => this.#toSummary(item));
  }

  stats(): PortalStats {
    let totalEnrollments = 0;
    let totalSpotsLeft = 0;
    for (const item of this.#activities.values()) {
      totalEnrollments += item.participants.length;
      totalSpotsLeft += Math.max(0, item.maxParticipants - item.participants.length);
    }
    return {
      totalActivities: this.#activities.size,
      totalEnrollments,
      totalSpotsLeft,
    };
  }

  signup(slug: string, rawEmail: string): ActionResult {
    const email = rawEmail.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(email)) {
      return {
        ok: false,
        status: 400,
        message: "Please enter a valid @mergington.edu student email address.",
      };
    }

    const activity = this.#activities.get(slug);
    if (!activity) {
      return { ok: false, status: 404, message: "Activity not found." };
    }

    if (activity.participants.includes(email)) {
      return {
        ok: false,
        status: 409,
        message: `${email} is already signed up for ${activity.name}.`,
      };
    }

    if (activity.participants.length >= activity.maxParticipants) {
      return {
        ok: false,
        status: 409,
        message: `${activity.name} has reached maximum capacity.`,
      };
    }

    activity.participants.push(email);
    return {
      ok: true,
      status: 200,
      message: `Signed up ${email} for ${activity.name}.`,
      activity: this.#toSummary(activity),
    };
  }

  unregister(slug: string, rawEmail: string): ActionResult {
    const email = rawEmail.trim().toLowerCase();
    const activity = this.#activities.get(slug);
    if (!activity) {
      return { ok: false, status: 404, message: "Activity not found." };
    }

    const index = activity.participants.indexOf(email);
    if (index === -1) {
      return {
        ok: false,
        status: 404,
        message: `${email} is not currently enrolled in ${activity.name}.`,
      };
    }

    activity.participants.splice(index, 1);
    return {
      ok: true,
      status: 200,
      message: `Unregistered ${email} from ${activity.name}.`,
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
