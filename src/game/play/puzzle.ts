export type PuzzleDir = "h" | "v";

export type PuzzlePiece = {
  id: string;
  brandId: string;
  dir: PuzzleDir;
  x: number;
  y: number;
  len: number;
  service?: boolean;
};

export type PuzzleBoard = {
  name: string;
  size: number;
  exitRow: number;
  pieces: PuzzlePiece[];
};

export const PUZZLE_LIMIT_MS = 45000;
export const PUZZLE_MAX_DISPATCH = 16;
export const PUZZLE_SIZE = 6;
export const PUZZLE_EXIT_ROW = 2;
export const PUZZLE_TARGET_LEN = 2;

export const PUZZLE_BOARDS: PuzzleBoard[] = [
  {
    "name": "1스테이지",
    "size": 6,
    "exitRow": 2,
    "pieces": [
      {
        "id": "target",
        "brandId": "manitou",
        "dir": "h",
        "x": 0,
        "y": 2,
        "len": 2,
        "service": true
      },
      {
        "id": "blocker",
        "brandId": "johndeere",
        "dir": "v",
        "x": 3,
        "y": 1,
        "len": 3
      },
      {
        "id": "excavator",
        "brandId": "yanmar",
        "dir": "h",
        "x": 0,
        "y": 0,
        "len": 2
      },
      {
        "id": "roller",
        "brandId": "hamm",
        "dir": "h",
        "x": 0,
        "y": 4,
        "len": 2
      },
      {
        "id": "loader",
        "brandId": "gehl",
        "dir": "v",
        "x": 5,
        "y": 3,
        "len": 2
      },
      {
        "id": "paver",
        "brandId": "voegle",
        "dir": "h",
        "x": 2,
        "y": 5,
        "len": 2
      }
    ]
  },
  {
    "name": "2스테이지",
    "size": 6,
    "exitRow": 2,
    "pieces": [
      {
        "id": "target",
        "brandId": "manitou",
        "dir": "h",
        "x": 0,
        "y": 2,
        "len": 2,
        "service": true
      },
      {
        "id": "gate",
        "brandId": "johndeere",
        "dir": "v",
        "x": 3,
        "y": 1,
        "len": 3
      },
      {
        "id": "p0",
        "brandId": "voegle",
        "dir": "v",
        "x": 4,
        "y": 0,
        "len": 3
      },
      {
        "id": "p1",
        "brandId": "yanmar",
        "dir": "v",
        "x": 0,
        "y": 0,
        "len": 2
      },
      {
        "id": "p2",
        "brandId": "voegle",
        "dir": "v",
        "x": 5,
        "y": 3,
        "len": 2
      },
      {
        "id": "p3",
        "brandId": "wirtgen",
        "dir": "h",
        "x": 0,
        "y": 5,
        "len": 2
      }
    ]
  },
  {
    "name": "3스테이지",
    "size": 6,
    "exitRow": 2,
    "pieces": [
      {
        "id": "target",
        "brandId": "manitou",
        "dir": "h",
        "x": 0,
        "y": 2,
        "len": 2,
        "service": true
      },
      {
        "id": "gate",
        "brandId": "johndeere",
        "dir": "v",
        "x": 3,
        "y": 0,
        "len": 3
      },
      {
        "id": "p0",
        "brandId": "kleemann",
        "dir": "h",
        "x": 4,
        "y": 0,
        "len": 2
      },
      {
        "id": "p1",
        "brandId": "yanmar",
        "dir": "v",
        "x": 5,
        "y": 4,
        "len": 2
      },
      {
        "id": "p2",
        "brandId": "wirtgen",
        "dir": "v",
        "x": 5,
        "y": 1,
        "len": 2
      },
      {
        "id": "p3",
        "brandId": "gehl",
        "dir": "h",
        "x": 1,
        "y": 3,
        "len": 2
      }
    ]
  },
  {
    "name": "4스테이지",
    "size": 6,
    "exitRow": 2,
    "pieces": [
      {
        "id": "target",
        "brandId": "manitou",
        "dir": "h",
        "x": 0,
        "y": 2,
        "len": 2,
        "service": true
      },
      {
        "id": "gate",
        "brandId": "johndeere",
        "dir": "v",
        "x": 2,
        "y": 1,
        "len": 3
      },
      {
        "id": "p0",
        "brandId": "yanmar",
        "dir": "h",
        "x": 3,
        "y": 1,
        "len": 2
      },
      {
        "id": "p1",
        "brandId": "johndeere",
        "dir": "h",
        "x": 4,
        "y": 3,
        "len": 2
      },
      {
        "id": "p2",
        "brandId": "wirtgen",
        "dir": "h",
        "x": 1,
        "y": 4,
        "len": 3
      },
      {
        "id": "p3",
        "brandId": "gehl",
        "dir": "v",
        "x": 3,
        "y": 2,
        "len": 2
      }
    ]
  },
  {
    "name": "5스테이지",
    "size": 6,
    "exitRow": 2,
    "pieces": [
      {
        "id": "target",
        "brandId": "manitou",
        "dir": "h",
        "x": 0,
        "y": 2,
        "len": 2,
        "service": true
      },
      {
        "id": "gate",
        "brandId": "johndeere",
        "dir": "v",
        "x": 3,
        "y": 0,
        "len": 3
      },
      {
        "id": "p0",
        "brandId": "yanmar",
        "dir": "h",
        "x": 2,
        "y": 4,
        "len": 3
      },
      {
        "id": "p1",
        "brandId": "yanmar",
        "dir": "h",
        "x": 4,
        "y": 5,
        "len": 2
      },
      {
        "id": "p2",
        "brandId": "johndeere",
        "dir": "v",
        "x": 2,
        "y": 2,
        "len": 2
      },
      {
        "id": "p3",
        "brandId": "voegle",
        "dir": "h",
        "x": 2,
        "y": 5,
        "len": 2
      }
    ]
  },
  {
    "name": "6스테이지",
    "size": 6,
    "exitRow": 2,
    "pieces": [
      {
        "id": "target",
        "brandId": "manitou",
        "dir": "h",
        "x": 0,
        "y": 2,
        "len": 2,
        "service": true
      },
      {
        "id": "gate",
        "brandId": "johndeere",
        "dir": "v",
        "x": 2,
        "y": 1,
        "len": 3
      },
      {
        "id": "p0",
        "brandId": "hamm",
        "dir": "v",
        "x": 4,
        "y": 1,
        "len": 3
      },
      {
        "id": "p1",
        "brandId": "yanmar",
        "dir": "h",
        "x": 1,
        "y": 0,
        "len": 2
      },
      {
        "id": "p2",
        "brandId": "hamm",
        "dir": "v",
        "x": 1,
        "y": 3,
        "len": 2
      },
      {
        "id": "p3",
        "brandId": "johndeere",
        "dir": "h",
        "x": 1,
        "y": 5,
        "len": 2
      },
      {
        "id": "p4",
        "brandId": "yanmar",
        "dir": "v",
        "x": 0,
        "y": 4,
        "len": 2
      }
    ]
  },
  {
    "name": "7스테이지",
    "size": 6,
    "exitRow": 2,
    "pieces": [
      {
        "id": "target",
        "brandId": "manitou",
        "dir": "h",
        "x": 1,
        "y": 2,
        "len": 2,
        "service": true
      },
      {
        "id": "gate",
        "brandId": "johndeere",
        "dir": "v",
        "x": 3,
        "y": 1,
        "len": 3
      },
      {
        "id": "mill",
        "brandId": "wirtgen",
        "dir": "v",
        "x": 4,
        "y": 2,
        "len": 2
      },
      {
        "id": "excavator",
        "brandId": "yanmar",
        "dir": "h",
        "x": 0,
        "y": 0,
        "len": 2
      },
      {
        "id": "paver",
        "brandId": "voegle",
        "dir": "h",
        "x": 4,
        "y": 0,
        "len": 2
      },
      {
        "id": "roller",
        "brandId": "hamm",
        "dir": "h",
        "x": 2,
        "y": 4,
        "len": 2
      },
      {
        "id": "loader",
        "brandId": "gehl",
        "dir": "v",
        "x": 0,
        "y": 3,
        "len": 2
      },
      {
        "id": "crusher",
        "brandId": "kleemann",
        "dir": "h",
        "x": 3,
        "y": 5,
        "len": 3
      }
    ]
  },
  {
    "name": "8스테이지",
    "size": 6,
    "exitRow": 2,
    "pieces": [
      {
        "id": "target",
        "brandId": "manitou",
        "dir": "h",
        "x": 1,
        "y": 2,
        "len": 2,
        "service": true
      },
      {
        "id": "gate",
        "brandId": "johndeere",
        "dir": "v",
        "x": 3,
        "y": 0,
        "len": 3
      },
      {
        "id": "mill",
        "brandId": "wirtgen",
        "dir": "v",
        "x": 5,
        "y": 1,
        "len": 3
      },
      {
        "id": "wall",
        "brandId": "gehl",
        "dir": "v",
        "x": 4,
        "y": 3,
        "len": 2
      },
      {
        "id": "excavator",
        "brandId": "yanmar",
        "dir": "h",
        "x": 0,
        "y": 0,
        "len": 2
      },
      {
        "id": "roller",
        "brandId": "hamm",
        "dir": "v",
        "x": 0,
        "y": 3,
        "len": 3
      },
      {
        "id": "paver",
        "brandId": "voegle",
        "dir": "h",
        "x": 1,
        "y": 4,
        "len": 3
      },
      {
        "id": "crusher",
        "brandId": "kleemann",
        "dir": "h",
        "x": 2,
        "y": 5,
        "len": 2
      },
      {
        "id": "tractor",
        "brandId": "johndeere",
        "dir": "h",
        "x": 4,
        "y": 0,
        "len": 2
      }
    ]
  },
  {
    "name": "9스테이지",
    "size": 6,
    "exitRow": 2,
    "pieces": [
      {
        "id": "target",
        "brandId": "manitou",
        "dir": "h",
        "x": 0,
        "y": 2,
        "len": 2,
        "service": true
      },
      {
        "id": "gate",
        "brandId": "johndeere",
        "dir": "v",
        "x": 3,
        "y": 0,
        "len": 3
      },
      {
        "id": "p0",
        "brandId": "johndeere",
        "dir": "h",
        "x": 3,
        "y": 3,
        "len": 2
      },
      {
        "id": "p1",
        "brandId": "johndeere",
        "dir": "h",
        "x": 4,
        "y": 1,
        "len": 2
      },
      {
        "id": "p2",
        "brandId": "kleemann",
        "dir": "v",
        "x": 0,
        "y": 4,
        "len": 2
      },
      {
        "id": "p3",
        "brandId": "hamm",
        "dir": "h",
        "x": 3,
        "y": 4,
        "len": 3
      },
      {
        "id": "p4",
        "brandId": "hamm",
        "dir": "h",
        "x": 0,
        "y": 3,
        "len": 2
      }
    ]
  },
  {
    "name": "10스테이지",
    "size": 6,
    "exitRow": 2,
    "pieces": [
      {
        "id": "target",
        "brandId": "manitou",
        "dir": "h",
        "x": 1,
        "y": 2,
        "len": 2,
        "service": true
      },
      {
        "id": "gate",
        "brandId": "johndeere",
        "dir": "v",
        "x": 3,
        "y": 0,
        "len": 3
      },
      {
        "id": "mill",
        "brandId": "wirtgen",
        "dir": "v",
        "x": 4,
        "y": 2,
        "len": 2
      },
      {
        "id": "wall",
        "brandId": "gehl",
        "dir": "v",
        "x": 5,
        "y": 2,
        "len": 3
      },
      {
        "id": "excavator",
        "brandId": "yanmar",
        "dir": "h",
        "x": 0,
        "y": 0,
        "len": 2
      },
      {
        "id": "roller",
        "brandId": "hamm",
        "dir": "h",
        "x": 4,
        "y": 0,
        "len": 2
      },
      {
        "id": "loader",
        "brandId": "gehl",
        "dir": "v",
        "x": 0,
        "y": 3,
        "len": 2
      },
      {
        "id": "paver",
        "brandId": "voegle",
        "dir": "h",
        "x": 1,
        "y": 4,
        "len": 3
      },
      {
        "id": "crusher",
        "brandId": "kleemann",
        "dir": "h",
        "x": 2,
        "y": 5,
        "len": 2
      }
    ]
  },
  {
    "name": "11스테이지",
    "size": 6,
    "exitRow": 2,
    "pieces": [
      {
        "id": "target",
        "brandId": "manitou",
        "dir": "h",
        "x": 0,
        "y": 2,
        "len": 2,
        "service": true
      },
      {
        "id": "gate",
        "brandId": "johndeere",
        "dir": "v",
        "x": 2,
        "y": 0,
        "len": 3
      },
      {
        "id": "p0",
        "brandId": "kleemann",
        "dir": "h",
        "x": 2,
        "y": 5,
        "len": 3
      },
      {
        "id": "p1",
        "brandId": "voegle",
        "dir": "h",
        "x": 4,
        "y": 0,
        "len": 2
      },
      {
        "id": "p2",
        "brandId": "wirtgen",
        "dir": "v",
        "x": 5,
        "y": 3,
        "len": 3
      },
      {
        "id": "p3",
        "brandId": "yanmar",
        "dir": "h",
        "x": 4,
        "y": 1,
        "len": 2
      },
      {
        "id": "p4",
        "brandId": "kleemann",
        "dir": "v",
        "x": 3,
        "y": 0,
        "len": 2
      }
    ]
  },
  {
    "name": "12스테이지",
    "size": 6,
    "exitRow": 2,
    "pieces": [
      {
        "id": "target",
        "brandId": "manitou",
        "dir": "h",
        "x": 1,
        "y": 2,
        "len": 2,
        "service": true
      },
      {
        "id": "gate",
        "brandId": "johndeere",
        "dir": "v",
        "x": 3,
        "y": 1,
        "len": 3
      },
      {
        "id": "p0",
        "brandId": "wirtgen",
        "dir": "v",
        "x": 0,
        "y": 4,
        "len": 2
      },
      {
        "id": "p1",
        "brandId": "wirtgen",
        "dir": "v",
        "x": 2,
        "y": 3,
        "len": 2
      },
      {
        "id": "p2",
        "brandId": "hamm",
        "dir": "v",
        "x": 2,
        "y": 0,
        "len": 2
      },
      {
        "id": "p3",
        "brandId": "johndeere",
        "dir": "v",
        "x": 5,
        "y": 1,
        "len": 3
      },
      {
        "id": "p4",
        "brandId": "johndeere",
        "dir": "h",
        "x": 3,
        "y": 4,
        "len": 2
      }
    ]
  },
  {
    "name": "13스테이지",
    "size": 6,
    "exitRow": 2,
    "pieces": [
      {
        "id": "target",
        "brandId": "manitou",
        "dir": "h",
        "x": 0,
        "y": 2,
        "len": 2,
        "service": true
      },
      {
        "id": "gate",
        "brandId": "johndeere",
        "dir": "v",
        "x": 2,
        "y": 0,
        "len": 3
      },
      {
        "id": "p0",
        "brandId": "voegle",
        "dir": "v",
        "x": 3,
        "y": 1,
        "len": 2
      },
      {
        "id": "p1",
        "brandId": "gehl",
        "dir": "h",
        "x": 0,
        "y": 5,
        "len": 3
      },
      {
        "id": "p2",
        "brandId": "wirtgen",
        "dir": "v",
        "x": 5,
        "y": 2,
        "len": 3
      },
      {
        "id": "p3",
        "brandId": "wirtgen",
        "dir": "h",
        "x": 4,
        "y": 1,
        "len": 2
      },
      {
        "id": "p4",
        "brandId": "gehl",
        "dir": "h",
        "x": 3,
        "y": 0,
        "len": 2
      },
      {
        "id": "p5",
        "brandId": "wirtgen",
        "dir": "v",
        "x": 1,
        "y": 3,
        "len": 2
      }
    ]
  },
  {
    "name": "14스테이지",
    "size": 6,
    "exitRow": 2,
    "pieces": [
      {
        "id": "target",
        "brandId": "manitou",
        "dir": "h",
        "x": 1,
        "y": 2,
        "len": 2,
        "service": true
      },
      {
        "id": "gate",
        "brandId": "johndeere",
        "dir": "v",
        "x": 4,
        "y": 1,
        "len": 3
      },
      {
        "id": "p0",
        "brandId": "gehl",
        "dir": "v",
        "x": 3,
        "y": 2,
        "len": 2
      },
      {
        "id": "p1",
        "brandId": "gehl",
        "dir": "h",
        "x": 0,
        "y": 1,
        "len": 2
      },
      {
        "id": "p2",
        "brandId": "gehl",
        "dir": "h",
        "x": 4,
        "y": 4,
        "len": 2
      },
      {
        "id": "p3",
        "brandId": "wirtgen",
        "dir": "v",
        "x": 2,
        "y": 3,
        "len": 2
      },
      {
        "id": "p4",
        "brandId": "gehl",
        "dir": "h",
        "x": 3,
        "y": 5,
        "len": 2
      },
      {
        "id": "p5",
        "brandId": "gehl",
        "dir": "v",
        "x": 5,
        "y": 0,
        "len": 3
      }
    ]
  },
  {
    "name": "15스테이지",
    "size": 6,
    "exitRow": 2,
    "pieces": [
      {
        "id": "target",
        "brandId": "manitou",
        "dir": "h",
        "x": 1,
        "y": 2,
        "len": 2,
        "service": true
      },
      {
        "id": "gate",
        "brandId": "johndeere",
        "dir": "v",
        "x": 4,
        "y": 1,
        "len": 3
      },
      {
        "id": "p0",
        "brandId": "kleemann",
        "dir": "h",
        "x": 1,
        "y": 0,
        "len": 2
      },
      {
        "id": "p1",
        "brandId": "johndeere",
        "dir": "h",
        "x": 1,
        "y": 3,
        "len": 3
      },
      {
        "id": "p2",
        "brandId": "kleemann",
        "dir": "h",
        "x": 0,
        "y": 4,
        "len": 2
      },
      {
        "id": "p3",
        "brandId": "gehl",
        "dir": "v",
        "x": 2,
        "y": 4,
        "len": 2
      },
      {
        "id": "p4",
        "brandId": "wirtgen",
        "dir": "v",
        "x": 5,
        "y": 1,
        "len": 2
      },
      {
        "id": "p5",
        "brandId": "wirtgen",
        "dir": "h",
        "x": 3,
        "y": 4,
        "len": 2
      }
    ]
  },
  {
    "name": "16스테이지",
    "size": 6,
    "exitRow": 2,
    "pieces": [
      {
        "id": "target",
        "brandId": "manitou",
        "dir": "h",
        "x": 0,
        "y": 2,
        "len": 2,
        "service": true
      },
      {
        "id": "gate",
        "brandId": "johndeere",
        "dir": "v",
        "x": 3,
        "y": 0,
        "len": 3
      },
      {
        "id": "p0",
        "brandId": "kleemann",
        "dir": "v",
        "x": 5,
        "y": 1,
        "len": 3
      },
      {
        "id": "p1",
        "brandId": "yanmar",
        "dir": "h",
        "x": 2,
        "y": 3,
        "len": 3
      },
      {
        "id": "p2",
        "brandId": "wirtgen",
        "dir": "h",
        "x": 3,
        "y": 4,
        "len": 2
      },
      {
        "id": "p3",
        "brandId": "voegle",
        "dir": "v",
        "x": 2,
        "y": 4,
        "len": 2
      },
      {
        "id": "p4",
        "brandId": "hamm",
        "dir": "v",
        "x": 4,
        "y": 1,
        "len": 2
      },
      {
        "id": "p5",
        "brandId": "voegle",
        "dir": "h",
        "x": 4,
        "y": 5,
        "len": 2
      }
    ]
  },
  {
    "name": "17스테이지",
    "size": 6,
    "exitRow": 2,
    "pieces": [
      {
        "id": "target",
        "brandId": "manitou",
        "dir": "h",
        "x": 1,
        "y": 2,
        "len": 2,
        "service": true
      },
      {
        "id": "gate",
        "brandId": "johndeere",
        "dir": "v",
        "x": 4,
        "y": 1,
        "len": 3
      },
      {
        "id": "p0",
        "brandId": "hamm",
        "dir": "v",
        "x": 0,
        "y": 3,
        "len": 2
      },
      {
        "id": "p1",
        "brandId": "kleemann",
        "dir": "h",
        "x": 1,
        "y": 1,
        "len": 2
      },
      {
        "id": "p2",
        "brandId": "johndeere",
        "dir": "v",
        "x": 3,
        "y": 1,
        "len": 2
      },
      {
        "id": "p3",
        "brandId": "hamm",
        "dir": "h",
        "x": 4,
        "y": 4,
        "len": 2
      },
      {
        "id": "p4",
        "brandId": "johndeere",
        "dir": "v",
        "x": 3,
        "y": 4,
        "len": 2
      },
      {
        "id": "p5",
        "brandId": "wirtgen",
        "dir": "v",
        "x": 5,
        "y": 0,
        "len": 3
      },
      {
        "id": "p6",
        "brandId": "kleemann",
        "dir": "v",
        "x": 2,
        "y": 4,
        "len": 2
      }
    ]
  },
  {
    "name": "18스테이지",
    "size": 6,
    "exitRow": 2,
    "pieces": [
      {
        "id": "target",
        "brandId": "manitou",
        "dir": "h",
        "x": 1,
        "y": 2,
        "len": 2,
        "service": true
      },
      {
        "id": "gate",
        "brandId": "johndeere",
        "dir": "v",
        "x": 4,
        "y": 1,
        "len": 3
      },
      {
        "id": "p0",
        "brandId": "kleemann",
        "dir": "v",
        "x": 0,
        "y": 4,
        "len": 2
      },
      {
        "id": "p1",
        "brandId": "kleemann",
        "dir": "h",
        "x": 0,
        "y": 3,
        "len": 3
      },
      {
        "id": "p2",
        "brandId": "gehl",
        "dir": "h",
        "x": 1,
        "y": 0,
        "len": 2
      },
      {
        "id": "p3",
        "brandId": "yanmar",
        "dir": "v",
        "x": 2,
        "y": 4,
        "len": 2
      },
      {
        "id": "p4",
        "brandId": "yanmar",
        "dir": "v",
        "x": 3,
        "y": 3,
        "len": 2
      },
      {
        "id": "p5",
        "brandId": "gehl",
        "dir": "v",
        "x": 5,
        "y": 1,
        "len": 2
      },
      {
        "id": "p6",
        "brandId": "wirtgen",
        "dir": "h",
        "x": 4,
        "y": 5,
        "len": 2
      }
    ]
  },
  {
    "name": "19스테이지",
    "size": 6,
    "exitRow": 2,
    "pieces": [
      {
        "id": "target",
        "brandId": "manitou",
        "dir": "h",
        "x": 0,
        "y": 2,
        "len": 2,
        "service": true
      },
      {
        "id": "gate",
        "brandId": "johndeere",
        "dir": "v",
        "x": 2,
        "y": 0,
        "len": 3
      },
      {
        "id": "p0",
        "brandId": "kleemann",
        "dir": "v",
        "x": 4,
        "y": 2,
        "len": 2
      },
      {
        "id": "p1",
        "brandId": "hamm",
        "dir": "h",
        "x": 0,
        "y": 3,
        "len": 3
      },
      {
        "id": "p2",
        "brandId": "kleemann",
        "dir": "h",
        "x": 2,
        "y": 4,
        "len": 3
      },
      {
        "id": "p3",
        "brandId": "voegle",
        "dir": "v",
        "x": 1,
        "y": 4,
        "len": 2
      },
      {
        "id": "p4",
        "brandId": "yanmar",
        "dir": "h",
        "x": 3,
        "y": 5,
        "len": 3
      },
      {
        "id": "p5",
        "brandId": "johndeere",
        "dir": "v",
        "x": 5,
        "y": 1,
        "len": 3
      },
      {
        "id": "p6",
        "brandId": "yanmar",
        "dir": "v",
        "x": 3,
        "y": 0,
        "len": 2
      }
    ]
  },
  {
    "name": "20스테이지",
    "size": 6,
    "exitRow": 2,
    "pieces": [
      {
        "id": "target",
        "brandId": "manitou",
        "dir": "h",
        "x": 1,
        "y": 2,
        "len": 2,
        "service": true
      },
      {
        "id": "gate",
        "brandId": "johndeere",
        "dir": "v",
        "x": 4,
        "y": 1,
        "len": 3
      },
      {
        "id": "p0",
        "brandId": "gehl",
        "dir": "v",
        "x": 2,
        "y": 3,
        "len": 2
      },
      {
        "id": "p1",
        "brandId": "voegle",
        "dir": "h",
        "x": 0,
        "y": 0,
        "len": 3
      },
      {
        "id": "p2",
        "brandId": "wirtgen",
        "dir": "v",
        "x": 5,
        "y": 3,
        "len": 2
      },
      {
        "id": "p3",
        "brandId": "yanmar",
        "dir": "v",
        "x": 1,
        "y": 3,
        "len": 2
      },
      {
        "id": "p4",
        "brandId": "kleemann",
        "dir": "v",
        "x": 5,
        "y": 1,
        "len": 2
      },
      {
        "id": "p5",
        "brandId": "kleemann",
        "dir": "h",
        "x": 1,
        "y": 1,
        "len": 2
      },
      {
        "id": "p6",
        "brandId": "hamm",
        "dir": "h",
        "x": 3,
        "y": 5,
        "len": 3
      },
      {
        "id": "p7",
        "brandId": "hamm",
        "dir": "h",
        "x": 3,
        "y": 4,
        "len": 2
      }
    ]
  },
  {
    "name": "21스테이지",
    "size": 6,
    "exitRow": 2,
    "pieces": [
      {
        "id": "target",
        "brandId": "manitou",
        "dir": "h",
        "x": 1,
        "y": 2,
        "len": 2,
        "service": true
      },
      {
        "id": "gate",
        "brandId": "johndeere",
        "dir": "v",
        "x": 3,
        "y": 0,
        "len": 3
      },
      {
        "id": "p0",
        "brandId": "yanmar",
        "dir": "v",
        "x": 0,
        "y": 0,
        "len": 2
      },
      {
        "id": "p1",
        "brandId": "hamm",
        "dir": "h",
        "x": 2,
        "y": 4,
        "len": 2
      },
      {
        "id": "p2",
        "brandId": "johndeere",
        "dir": "v",
        "x": 4,
        "y": 2,
        "len": 3
      },
      {
        "id": "p3",
        "brandId": "wirtgen",
        "dir": "v",
        "x": 5,
        "y": 4,
        "len": 2
      },
      {
        "id": "p4",
        "brandId": "gehl",
        "dir": "v",
        "x": 1,
        "y": 3,
        "len": 2
      },
      {
        "id": "p5",
        "brandId": "gehl",
        "dir": "v",
        "x": 0,
        "y": 2,
        "len": 2
      },
      {
        "id": "p6",
        "brandId": "voegle",
        "dir": "h",
        "x": 1,
        "y": 5,
        "len": 3
      }
    ]
  },
  {
    "name": "22스테이지",
    "size": 6,
    "exitRow": 2,
    "pieces": [
      {
        "id": "target",
        "brandId": "manitou",
        "dir": "h",
        "x": 1,
        "y": 2,
        "len": 2,
        "service": true
      },
      {
        "id": "gate",
        "brandId": "johndeere",
        "dir": "v",
        "x": 4,
        "y": 1,
        "len": 3
      },
      {
        "id": "p0",
        "brandId": "wirtgen",
        "dir": "h",
        "x": 4,
        "y": 4,
        "len": 2
      },
      {
        "id": "p1",
        "brandId": "kleemann",
        "dir": "h",
        "x": 2,
        "y": 5,
        "len": 3
      },
      {
        "id": "p2",
        "brandId": "johndeere",
        "dir": "h",
        "x": 3,
        "y": 0,
        "len": 3
      },
      {
        "id": "p3",
        "brandId": "gehl",
        "dir": "v",
        "x": 3,
        "y": 3,
        "len": 2
      },
      {
        "id": "p4",
        "brandId": "hamm",
        "dir": "v",
        "x": 1,
        "y": 3,
        "len": 2
      },
      {
        "id": "p5",
        "brandId": "gehl",
        "dir": "h",
        "x": 1,
        "y": 1,
        "len": 2
      },
      {
        "id": "p6",
        "brandId": "kleemann",
        "dir": "v",
        "x": 0,
        "y": 3,
        "len": 2
      },
      {
        "id": "p7",
        "brandId": "johndeere",
        "dir": "v",
        "x": 2,
        "y": 3,
        "len": 2
      }
    ]
  },
  {
    "name": "23스테이지",
    "size": 6,
    "exitRow": 2,
    "pieces": [
      {
        "id": "target",
        "brandId": "manitou",
        "dir": "h",
        "x": 1,
        "y": 2,
        "len": 2,
        "service": true
      },
      {
        "id": "gate",
        "brandId": "johndeere",
        "dir": "v",
        "x": 3,
        "y": 0,
        "len": 3
      },
      {
        "id": "p0",
        "brandId": "yanmar",
        "dir": "v",
        "x": 5,
        "y": 0,
        "len": 2
      },
      {
        "id": "p1",
        "brandId": "kleemann",
        "dir": "v",
        "x": 5,
        "y": 3,
        "len": 2
      },
      {
        "id": "p2",
        "brandId": "wirtgen",
        "dir": "h",
        "x": 0,
        "y": 0,
        "len": 3
      },
      {
        "id": "p3",
        "brandId": "gehl",
        "dir": "v",
        "x": 0,
        "y": 4,
        "len": 2
      },
      {
        "id": "p4",
        "brandId": "hamm",
        "dir": "v",
        "x": 0,
        "y": 1,
        "len": 2
      },
      {
        "id": "p5",
        "brandId": "gehl",
        "dir": "v",
        "x": 1,
        "y": 3,
        "len": 2
      },
      {
        "id": "p6",
        "brandId": "johndeere",
        "dir": "v",
        "x": 4,
        "y": 3,
        "len": 3
      },
      {
        "id": "p7",
        "brandId": "wirtgen",
        "dir": "h",
        "x": 2,
        "y": 4,
        "len": 2
      }
    ]
  },
  {
    "name": "24스테이지",
    "size": 6,
    "exitRow": 2,
    "pieces": [
      {
        "id": "target",
        "brandId": "manitou",
        "dir": "h",
        "x": 0,
        "y": 2,
        "len": 2,
        "service": true
      },
      {
        "id": "gate",
        "brandId": "johndeere",
        "dir": "v",
        "x": 3,
        "y": 1,
        "len": 3
      },
      {
        "id": "p0",
        "brandId": "johndeere",
        "dir": "h",
        "x": 3,
        "y": 4,
        "len": 2
      },
      {
        "id": "p1",
        "brandId": "gehl",
        "dir": "v",
        "x": 5,
        "y": 1,
        "len": 2
      },
      {
        "id": "p2",
        "brandId": "johndeere",
        "dir": "h",
        "x": 0,
        "y": 3,
        "len": 3
      },
      {
        "id": "p3",
        "brandId": "hamm",
        "dir": "v",
        "x": 2,
        "y": 1,
        "len": 2
      },
      {
        "id": "p4",
        "brandId": "yanmar",
        "dir": "v",
        "x": 2,
        "y": 4,
        "len": 2
      },
      {
        "id": "p5",
        "brandId": "voegle",
        "dir": "v",
        "x": 1,
        "y": 0,
        "len": 2
      },
      {
        "id": "p6",
        "brandId": "yanmar",
        "dir": "v",
        "x": 0,
        "y": 4,
        "len": 2
      },
      {
        "id": "p7",
        "brandId": "wirtgen",
        "dir": "h",
        "x": 4,
        "y": 0,
        "len": 2
      },
      {
        "id": "p8",
        "brandId": "gehl",
        "dir": "v",
        "x": 4,
        "y": 1,
        "len": 2
      }
    ]
  },
  {
    "name": "25스테이지",
    "size": 6,
    "exitRow": 2,
    "pieces": [
      {
        "id": "target",
        "brandId": "manitou",
        "dir": "h",
        "x": 0,
        "y": 2,
        "len": 2,
        "service": true
      },
      {
        "id": "gate",
        "brandId": "johndeere",
        "dir": "v",
        "x": 3,
        "y": 1,
        "len": 3
      },
      {
        "id": "p0",
        "brandId": "johndeere",
        "dir": "h",
        "x": 3,
        "y": 4,
        "len": 2
      },
      {
        "id": "p1",
        "brandId": "gehl",
        "dir": "v",
        "x": 5,
        "y": 1,
        "len": 2
      },
      {
        "id": "p2",
        "brandId": "johndeere",
        "dir": "h",
        "x": 0,
        "y": 3,
        "len": 3
      },
      {
        "id": "p3",
        "brandId": "hamm",
        "dir": "v",
        "x": 2,
        "y": 1,
        "len": 2
      },
      {
        "id": "p4",
        "brandId": "yanmar",
        "dir": "v",
        "x": 2,
        "y": 4,
        "len": 2
      },
      {
        "id": "p5",
        "brandId": "voegle",
        "dir": "v",
        "x": 1,
        "y": 0,
        "len": 2
      },
      {
        "id": "p6",
        "brandId": "yanmar",
        "dir": "v",
        "x": 0,
        "y": 4,
        "len": 2
      },
      {
        "id": "p7",
        "brandId": "wirtgen",
        "dir": "h",
        "x": 4,
        "y": 0,
        "len": 2
      },
      {
        "id": "p8",
        "brandId": "gehl",
        "dir": "v",
        "x": 4,
        "y": 1,
        "len": 2
      }
    ]
  },
  {
    "name": "26스테이지",
    "size": 6,
    "exitRow": 2,
    "pieces": [
      {
        "id": "target",
        "brandId": "manitou",
        "dir": "h",
        "x": 0,
        "y": 2,
        "len": 2,
        "service": true
      },
      {
        "id": "gate",
        "brandId": "johndeere",
        "dir": "v",
        "x": 3,
        "y": 1,
        "len": 3
      },
      {
        "id": "p0",
        "brandId": "johndeere",
        "dir": "h",
        "x": 3,
        "y": 4,
        "len": 2
      },
      {
        "id": "p1",
        "brandId": "gehl",
        "dir": "v",
        "x": 5,
        "y": 1,
        "len": 2
      },
      {
        "id": "p2",
        "brandId": "johndeere",
        "dir": "h",
        "x": 0,
        "y": 3,
        "len": 3
      },
      {
        "id": "p3",
        "brandId": "hamm",
        "dir": "v",
        "x": 2,
        "y": 1,
        "len": 2
      },
      {
        "id": "p4",
        "brandId": "yanmar",
        "dir": "v",
        "x": 2,
        "y": 4,
        "len": 2
      },
      {
        "id": "p5",
        "brandId": "voegle",
        "dir": "v",
        "x": 1,
        "y": 0,
        "len": 2
      },
      {
        "id": "p6",
        "brandId": "yanmar",
        "dir": "v",
        "x": 0,
        "y": 4,
        "len": 2
      },
      {
        "id": "p7",
        "brandId": "wirtgen",
        "dir": "h",
        "x": 4,
        "y": 0,
        "len": 2
      },
      {
        "id": "p8",
        "brandId": "gehl",
        "dir": "v",
        "x": 4,
        "y": 1,
        "len": 2
      }
    ]
  },
  {
    "name": "27스테이지",
    "size": 6,
    "exitRow": 2,
    "pieces": [
      {
        "id": "target",
        "brandId": "manitou",
        "dir": "h",
        "x": 0,
        "y": 2,
        "len": 2,
        "service": true
      },
      {
        "id": "gate",
        "brandId": "johndeere",
        "dir": "v",
        "x": 3,
        "y": 1,
        "len": 3
      },
      {
        "id": "p0",
        "brandId": "johndeere",
        "dir": "h",
        "x": 3,
        "y": 4,
        "len": 2
      },
      {
        "id": "p1",
        "brandId": "gehl",
        "dir": "v",
        "x": 5,
        "y": 1,
        "len": 2
      },
      {
        "id": "p2",
        "brandId": "johndeere",
        "dir": "h",
        "x": 0,
        "y": 3,
        "len": 3
      },
      {
        "id": "p3",
        "brandId": "hamm",
        "dir": "v",
        "x": 2,
        "y": 1,
        "len": 2
      },
      {
        "id": "p4",
        "brandId": "yanmar",
        "dir": "v",
        "x": 2,
        "y": 4,
        "len": 2
      },
      {
        "id": "p5",
        "brandId": "voegle",
        "dir": "v",
        "x": 1,
        "y": 0,
        "len": 2
      },
      {
        "id": "p6",
        "brandId": "yanmar",
        "dir": "v",
        "x": 0,
        "y": 4,
        "len": 2
      },
      {
        "id": "p7",
        "brandId": "wirtgen",
        "dir": "h",
        "x": 4,
        "y": 0,
        "len": 2
      },
      {
        "id": "p8",
        "brandId": "gehl",
        "dir": "v",
        "x": 4,
        "y": 1,
        "len": 2
      }
    ]
  },
  {
    "name": "28스테이지",
    "size": 6,
    "exitRow": 2,
    "pieces": [
      {
        "id": "target",
        "brandId": "manitou",
        "dir": "h",
        "x": 1,
        "y": 2,
        "len": 2,
        "service": true
      },
      {
        "id": "gate",
        "brandId": "johndeere",
        "dir": "v",
        "x": 3,
        "y": 1,
        "len": 3
      },
      {
        "id": "p0",
        "brandId": "gehl",
        "dir": "h",
        "x": 2,
        "y": 5,
        "len": 2
      },
      {
        "id": "p1",
        "brandId": "wirtgen",
        "dir": "v",
        "x": 4,
        "y": 2,
        "len": 2
      },
      {
        "id": "p2",
        "brandId": "johndeere",
        "dir": "v",
        "x": 2,
        "y": 0,
        "len": 2
      },
      {
        "id": "p3",
        "brandId": "kleemann",
        "dir": "v",
        "x": 5,
        "y": 4,
        "len": 2
      },
      {
        "id": "p4",
        "brandId": "voegle",
        "dir": "v",
        "x": 0,
        "y": 2,
        "len": 2
      },
      {
        "id": "p5",
        "brandId": "yanmar",
        "dir": "v",
        "x": 5,
        "y": 2,
        "len": 2
      },
      {
        "id": "p6",
        "brandId": "johndeere",
        "dir": "h",
        "x": 3,
        "y": 0,
        "len": 2
      },
      {
        "id": "p7",
        "brandId": "wirtgen",
        "dir": "v",
        "x": 1,
        "y": 4,
        "len": 2
      },
      {
        "id": "p8",
        "brandId": "gehl",
        "dir": "v",
        "x": 0,
        "y": 4,
        "len": 2
      },
      {
        "id": "p9",
        "brandId": "gehl",
        "dir": "h",
        "x": 3,
        "y": 4,
        "len": 2
      }
    ]
  },
  {
    "name": "29스테이지",
    "size": 6,
    "exitRow": 2,
    "pieces": [
      {
        "id": "target",
        "brandId": "manitou",
        "dir": "h",
        "x": 1,
        "y": 2,
        "len": 2,
        "service": true
      },
      {
        "id": "gate",
        "brandId": "johndeere",
        "dir": "v",
        "x": 3,
        "y": 1,
        "len": 3
      },
      {
        "id": "p0",
        "brandId": "gehl",
        "dir": "h",
        "x": 3,
        "y": 4,
        "len": 2
      },
      {
        "id": "p1",
        "brandId": "kleemann",
        "dir": "h",
        "x": 1,
        "y": 0,
        "len": 2
      },
      {
        "id": "p2",
        "brandId": "hamm",
        "dir": "v",
        "x": 4,
        "y": 0,
        "len": 2
      },
      {
        "id": "p3",
        "brandId": "johndeere",
        "dir": "v",
        "x": 2,
        "y": 3,
        "len": 2
      },
      {
        "id": "p4",
        "brandId": "gehl",
        "dir": "v",
        "x": 1,
        "y": 4,
        "len": 2
      },
      {
        "id": "p5",
        "brandId": "johndeere",
        "dir": "v",
        "x": 5,
        "y": 4,
        "len": 2
      },
      {
        "id": "p6",
        "brandId": "voegle",
        "dir": "v",
        "x": 0,
        "y": 3,
        "len": 3
      },
      {
        "id": "p7",
        "brandId": "yanmar",
        "dir": "v",
        "x": 5,
        "y": 2,
        "len": 2
      }
    ]
  },
  {
    "name": "30스테이지",
    "size": 6,
    "exitRow": 2,
    "pieces": [
      {
        "id": "target",
        "brandId": "manitou",
        "dir": "h",
        "x": 0,
        "y": 2,
        "len": 2,
        "service": true
      },
      {
        "id": "gate",
        "brandId": "johndeere",
        "dir": "v",
        "x": 2,
        "y": 1,
        "len": 3
      },
      {
        "id": "p0",
        "brandId": "voegle",
        "dir": "h",
        "x": 3,
        "y": 0,
        "len": 2
      },
      {
        "id": "p1",
        "brandId": "wirtgen",
        "dir": "h",
        "x": 0,
        "y": 5,
        "len": 2
      },
      {
        "id": "p2",
        "brandId": "wirtgen",
        "dir": "v",
        "x": 4,
        "y": 2,
        "len": 2
      },
      {
        "id": "p3",
        "brandId": "voegle",
        "dir": "v",
        "x": 5,
        "y": 0,
        "len": 3
      },
      {
        "id": "p4",
        "brandId": "gehl",
        "dir": "v",
        "x": 0,
        "y": 3,
        "len": 2
      },
      {
        "id": "p5",
        "brandId": "kleemann",
        "dir": "h",
        "x": 2,
        "y": 5,
        "len": 2
      },
      {
        "id": "p6",
        "brandId": "wirtgen",
        "dir": "v",
        "x": 3,
        "y": 1,
        "len": 2
      },
      {
        "id": "p7",
        "brandId": "hamm",
        "dir": "h",
        "x": 1,
        "y": 4,
        "len": 2
      },
      {
        "id": "p9",
        "brandId": "yanmar",
        "dir": "v",
        "x": 3,
        "y": 3,
        "len": 2
      }
    ]
  }
];

export function clonePieces(pieces: PuzzlePiece[]) {
  return pieces.map((piece) => ({ ...piece }));
}

export function boardForStage(stage: number, targetBrandId = "manitou") {
  const safe = Math.max(1, Math.min(PUZZLE_BOARDS.length, Math.floor(stage) || 1));
  const index = Math.min(PUZZLE_BOARDS.length - 1, safe - 1);
  const board = PUZZLE_BOARDS[index];
  return {
    ...board,
    pieces: clonePieces(board.pieces).map((piece) =>
      piece.service ? { ...piece, brandId: targetBrandId } : piece,
    ),
  };
}

export function boardForDispatch(count: number, targetBrandId = "manitou") {
  return boardForStage(count + 1, targetBrandId);
}

export function cellsOf(piece: PuzzlePiece) {
  return Array.from({ length: piece.len }, (_, index) =>
    piece.dir === "h" ? { x: piece.x + index, y: piece.y } : { x: piece.x, y: piece.y + index },
  );
}

function cellIndex(board: PuzzleBoard, x: number, y: number) {
  return y * board.size + x;
}

function occupancy(board: PuzzleBoard, pieces: PuzzlePiece[], ignoreId?: string) {
  const grid = new Uint8Array(board.size * board.size);
  for (const piece of pieces) {
    if (piece.id === ignoreId) continue;
    for (let index = 0; index < piece.len; index += 1) {
      const x = piece.dir === "h" ? piece.x + index : piece.x;
      const y = piece.dir === "v" ? piece.y + index : piece.y;
      if (!onBoard(board, x, y)) continue;
      grid[cellIndex(board, x, y)] = 1;
    }
  }
  return grid;
}

export function occupied(pieces: PuzzlePiece[], ignoreId?: string) {
  const set = new Set<string>();
  for (const piece of pieces) {
    if (piece.id === ignoreId) continue;
    for (const cell of cellsOf(piece)) {
      if (cell.x < 0 || cell.y < 0) continue;
      set.add(`${cell.x},${cell.y}`);
    }
  }
  return set;
}

export function targetPiece(pieces: PuzzlePiece[]) {
  return pieces.find((piece) => piece.service) ?? null;
}

export function isTargetExited(board: PuzzleBoard, pieces: PuzzlePiece[]) {
  const target = targetPiece(pieces);
  return !!target && target.dir === "h" && target.y === board.exitRow && target.x + target.len > board.size;
}

function onBoard(board: PuzzleBoard, x: number, y: number) {
  return x >= 0 && y >= 0 && x < board.size && y < board.size;
}

function canOccupy(board: PuzzleBoard, taken: Uint8Array, piece: PuzzlePiece, x: number, y: number) {
  const exiting =
    !!piece.service &&
    piece.dir === "h" &&
    y === board.exitRow &&
    x + piece.len === board.size + 1;
  for (let index = 0; index < piece.len; index += 1) {
    const cx = piece.dir === "h" ? x + index : x;
    const cy = piece.dir === "v" ? y + index : y;
    if (exiting && cx === board.size) continue;
    if (!onBoard(board, cx, cy) || taken[cellIndex(board, cx, cy)]) return false;
  }
  return true;
}

export function canPlace(board: PuzzleBoard, pieces: PuzzlePiece[], piece: PuzzlePiece, x: number, y: number) {
  return canOccupy(board, occupancy(board, pieces, piece.id), piece, x, y);
}

export function slideLimit(board: PuzzleBoard, pieces: PuzzlePiece[], id: string, dir: 1 | -1) {
  const piece = pieces.find((item) => item.id === id);
  if (!piece) return 0;
  const taken = occupancy(board, pieces, piece.id);
  let steps = 0;
  let x = piece.x;
  let y = piece.y;
  const maxSteps = board.size + 1;
  while (steps < maxSteps) {
    const nx = piece.dir === "h" ? x + dir : x;
    const ny = piece.dir === "v" ? y + dir : y;
    if (!canOccupy(board, taken, piece, nx, ny)) break;
    x = nx;
    y = ny;
    steps += 1;
    if (piece.service && x + piece.len > board.size) break;
  }
  return steps;
}

export function slidePiece(board: PuzzleBoard, pieces: PuzzlePiece[], id: string, delta: number) {
  const piece = pieces.find((item) => item.id === id);
  if (!piece || delta === 0) return pieces;
  const step = delta > 0 ? 1 : -1;
  const limit = slideLimit(board, pieces, id, step);
  const moved = Math.min(Math.abs(delta), limit);
  if (moved <= 0) return pieces;
  const x = piece.dir === "h" ? piece.x + step * moved : piece.x;
  const y = piece.dir === "v" ? piece.y + step * moved : piece.y;
  return pieces.map((item) => (item.id === id ? { ...item, x, y } : item));
}

export function targetCanExit(board: PuzzleBoard, pieces: PuzzlePiece[]) {
  const target = targetPiece(pieces);
  if (!target || target.dir !== "h" || target.y !== board.exitRow) return false;
  if (isTargetExited(board, pieces)) return true;
  return slideLimit(board, pieces, target.id, 1) >= board.size - (target.x + target.len) + 1;
}

export function vanCanExit(board: PuzzleBoard, pieces: PuzzlePiece[]) {
  return targetCanExit(board, pieces);
}

function packState(pieces: PuzzlePiece[]) {
  return pieces.map((piece) => `${piece.x},${piece.y}`).join("|");
}

function applyPacked(pieces: PuzzlePiece[], packed: string) {
  const slots = packed.split("|");
  return pieces.map((piece, index) => {
    const [x, y] = slots[index].split(",");
    return { ...piece, x: Number(x), y: Number(y) };
  });
}

function walkSolutions(board: PuzzleBoard, startPieces: PuzzlePiece[]) {
  const start = clonePieces(startPieces);
  const startKey = packState(start);
  const queue = [startKey];
  const first = new Map<string, { id: string; delta: number } | null>([[startKey, null]]);
  const depth = new Map<string, number>([[startKey, 0]]);
  let head = 0;
  while (head < queue.length) {
    const state = queue[head];
    head += 1;
    const live = applyPacked(start, state);
    if (isTargetExited(board, live)) {
      return { first: first.get(state) ?? null, depth: depth.get(state) ?? 0 };
    }
    for (let pieceIndex = 0; pieceIndex < live.length; pieceIndex += 1) {
      const piece = live[pieceIndex];
      for (const dir of [-1, 1] as const) {
        const limit = slideLimit(board, live, piece.id, dir);
        for (let dist = 1; dist <= limit; dist += 1) {
          const next = live.map((item, index) => {
            if (index !== pieceIndex) return item;
            return {
              ...item,
              x: item.dir === "h" ? item.x + dir * dist : item.x,
              y: item.dir === "v" ? item.y + dir * dist : item.y,
            };
          });
          const key = packState(next);
          if (depth.has(key)) continue;
          depth.set(key, (depth.get(state) ?? 0) + 1);
          first.set(key, first.get(state) ?? { id: piece.id, delta: dir * dist });
          queue.push(key);
        }
      }
    }
  }
  return null;
}

export function hintMove(board: PuzzleBoard, pieces: PuzzlePiece[]) {
  if (isTargetExited(board, pieces)) return null;
  return walkSolutions(board, pieces)?.first ?? null;
}

export function boardIsWellFormed(board: PuzzleBoard) {
  if (board.size !== PUZZLE_SIZE) return false;
  const target = targetPiece(board.pieces);
  if (!target || target.brandId !== "manitou" || target.dir !== "h" || target.y !== board.exitRow) return false;
  if (target.len !== PUZZLE_TARGET_LEN) return false;
  const ids = new Set<string>();
  const taken = new Set<string>();
  for (const piece of board.pieces) {
    if (ids.has(piece.id)) return false;
    ids.add(piece.id);
    if (piece.len !== 2 && piece.len !== 3) return false;
    for (const cell of cellsOf(piece)) {
      if (!onBoard(board, cell.x, cell.y)) return false;
      const key = `${cell.x},${cell.y}`;
      if (taken.has(key)) return false;
      taken.add(key);
    }
  }
  return !isTargetExited(board, board.pieces);
}

export function minMovesToExit(board: PuzzleBoard) {
  if (!boardIsWellFormed(board)) return -1;
  return walkSolutions(board, board.pieces)?.depth ?? -1;
}
