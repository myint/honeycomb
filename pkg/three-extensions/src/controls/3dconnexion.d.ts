/**
 * TypeScript declarations for 3Dconnexion WebDriver API
 * Based on the 3dconnexion.min.js library v0.7.0+
 */

declare global {
  class _3Dconnexion {
    constructor(client: _3Dconnexion.Client);

    version: string;
    client: _3Dconnexion.Client;
    session: any;
    connected: boolean;

    connect(): boolean;
    create3dmouse(domElement: HTMLElement, appName: string, options?: number): void;
    update3dcontroller(data: any): void;
    delete3dmouse(): void;
  }

  namespace _3Dconnexion {
    interface Client {
      // Connection callbacks
      onConnect?: () => void;
      on3dmouseCreated?: () => void;
      onDisconnect?: (reason: string) => void;

      // Motion callbacks
      onStartMotion?: () => void;
      onStopMotion?: () => void;

      // View getters
      getViewMatrix?: () => number[];
      getViewExtents?: () => number[];
      getViewFrustum?: () => number[];
      getFov?: () => number;
      getPerspective?: () => boolean;
      getViewRotatable?: () => boolean;
      getViewTarget?: () => number[];

      // View setters
      setViewMatrix?: (matrix: number[]) => void;
      setViewExtents?: (extents: number[]) => void;
      setFov?: (fov: number) => void;
      setTarget?: (target: number[]) => void;

      // Model getters
      getModelExtents?: () => number[];
      getFloorPlane?: () => number[];
      getUnitsToMeters?: () => number;

      // Pivot
      getPivotPosition?: () => number[];
      setPivotPosition?: (position: number[]) => void;
      setPivotVisible?: (visible: boolean) => void;

      // Hit testing
      getLookAt?: () => number[] | null;
      setLookFrom?: (position: number[]) => void;
      setLookDirection?: (direction: number[]) => void;
      setLookAperture?: (aperture: number) => void;
      setSelectionOnly?: (selectionOnly: boolean) => void;

      // Selection
      getSelectionAffine?: () => number[];
      getSelectionEmpty?: () => boolean;
      getSelectionExtents?: () => number[];
      setSelectionAffine?: (matrix: number[]) => void;

      // Pointer
      getPointerPosition?: () => number[];

      // Coordinate system
      getCoordinateSystem?: () => number[];
      getConstructionPlane?: () => number[];
      getFrontView?: () => number[];

      // Commands
      setActiveCommand?: (commandId: string) => void;

      // Events
      setKeyPress?: (key: number) => void;
      setKeyRelease?: (key: number) => void;
      setSettingsChanged?: () => void;

      // Transactions
      setTransaction?: (transaction: number) => void;
      setMoving?: (moving: boolean) => void;

      // Frame timing
      getFrameTimingSource?: () => number;
      getFrameTime?: () => number;
    }
  }

  // Autobahn (WebSocket library used by 3Dconnexion)
  namespace ab {
    function connect(
      url: string,
      onOpen: (session: any) => void,
      onClose: (code: number, reason: string) => void,
      options?: any
    ): void;
  }

  interface Window {
    _3Dconnexion: typeof _3Dconnexion;
    ab: typeof ab;
  }
}

export {};
