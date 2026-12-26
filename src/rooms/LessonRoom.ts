import type { Client } from "colyseus";
import { CafeRoom } from "./CafeRoom.js";
import { updateProfile } from "../profiles.js";
import { finishStep } from "../shared/collection.js";
import { createLesson, lessonBot } from "../shared/lesson.js";
import type { Match } from "../shared/rules.js";

/** A round at the tutorial table: one player, Barista Bot, always the same cards, and all the time in the world. */
export class LessonRoom extends CafeRoom {
  maxClients = 1;
  protected timed = false;

  onCreate() {
    super.onCreate();
    this.state.lesson = true;
  }

  async onJoin(client: Client, options: any) {
    super.onJoin(client, options);
    this.seatBot(1);
    await this.startMatch();
  }

  /** Nobody plays with their own cards here. */
  protected readProfiles() { return Promise.resolve([null, null]); }

  protected deal(): Match { return this.dealt(createLesson(this.match?.nextId)); }

  /** Its cards are on the table already, not shuffled from anyone's deck. */
  protected dealt(match: Match): Match {
    this.decks = match.sides.map(({ deck, hand }) => [...deck, ...hand.map(({ card }) => card)]);
    return match;
  }

  protected think(seat: number) { return lessonBot(this.match, seat); }

  /** It pays nothing, but it's one of the first steps. */
  protected pay() {
    const [player] = this.players;
    if (player) { this.save(updateProfile(player, (profile) => finishStep(profile, "lesson"))); }
  }
}
