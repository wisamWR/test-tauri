import { Repository } from "./Repository";
import type { Dosen } from "../models/Dosen";
import type Database from "@tauri-apps/plugin-sql";

export class DosenRepository extends Repository<Dosen> {
  constructor(db: Database) {
    super(db, "dosen");
  }

  async insert(data: Omit<Dosen, "id">): Promise<Dosen> {
    const result = await this.db.execute(
      `INSERT INTO dosen (nidn, nama, matakuliah, email)
       VALUES ($1, $2, $3, $4)`,
      [data.nidn, data.nama, data.matakuliah, data.email],
    );

    return {
      id: result.lastInsertId,
      ...data,
    };
  }

  async update(
    id: number,
    data: Partial<Dosen>,
  ): Promise<Dosen | undefined> {
    const existing = await this.findById(id);

    if (!existing) {
      return undefined;
    }

    const updated = {
      ...existing,
      ...data,
    };

    await this.db.execute(
      `UPDATE dosen
       SET nidn = $1,
           nama = $2,
           matakuliah = $3,
           email = $4
       WHERE id = $5`,
      [
        updated.nidn,
        updated.nama,
        updated.matakuliah,
        updated.email,
        id,
      ],
    );

    return updated;
  }

  async findByNidn(nidn: string): Promise<Dosen | undefined> {
    const rows = await this.db.select<Dosen[]>(
      `SELECT * FROM dosen WHERE nidn = $1`,
      [nidn],
    );

    return rows[0];
  }

  async searchByNidn(nidnPattern: string): Promise<Dosen[]> {
    return await this.db.select<Dosen[]>(
      `SELECT * FROM dosen WHERE nidn LIKE $1`,
      [`%${nidnPattern}%`],
    );
  }
}
