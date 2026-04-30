import sqlite3
import shutil
from pathlib import Path

BASE_DIR = Path(__file__).parent
DB_FILE = BASE_DIR / "resumeforge.db"

def get_db():
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    return conn

def organize_resumes():
    """Finds stray resumes in BASE_DIR, moves them to company folders, and updates DB."""
    count = 0
    if not DB_FILE.exists():
        print(f"Database not found at {DB_FILE}. Ensure you have run the backend at least once.")
        return

    with get_db() as conn:
        for file_path in BASE_DIR.glob("latex_Code_*.txt"):
            if file_path.name == "latex_code_original.txt":
                continue
            
            filename_base = file_path.stem
            if filename_base.startswith("latex_Code_"):
                suffix_part = filename_base[len("latex_Code_"):]
                
                parts = suffix_part.rsplit('_v', 1)
                if len(parts) == 2 and parts[1].isdigit():
                    company = parts[0]
                else:
                    company = suffix_part
                    
                if not company:
                    continue
                    
                target_folder = BASE_DIR / company
                target_folder.mkdir(parents=True, exist_ok=True)
                target_path = target_folder / file_path.name
                
                if file_path.resolve() != target_path.resolve():
                    shutil.move(str(file_path), str(target_path))
                    # Update database if necessary
                    try:
                        conn.execute(
                            "UPDATE applications SET output_folder = ? WHERE output_file = ?",
                            (company, file_path.name)
                        )
                    except sqlite3.OperationalError as e:
                        print(f"Error updating database for {file_path.name}: {e}")
                    
                    count += 1
                    print(f"Moved {file_path.name} to {company}/")
        
        if count > 0:
            conn.commit()
            print(f"\nSuccessfully organized {count} resumes into company folders.")
        else:
            print("No stray resumes found to organize.")

if __name__ == "__main__":
    print("Organizing resumes...")
    organize_resumes()
