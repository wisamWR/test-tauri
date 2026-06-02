import Database from "@tauri-apps/plugin-sql";

export class DatabaseConnection {
  private static instance: Database;

  static async getInstance(): Promise<Database> {
    if (!DatabaseConnection.instance) {
      DatabaseConnection.instance = await Database.load("sqlite:mahasiswa.db");
    }

    return DatabaseConnection.instance;
  }
}
