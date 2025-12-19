import './3dconnexion.d.ts';
import { Camera, Matrix4, Vector3, PerspectiveCamera } from 'three';

/**
 * 3Dconnexion SpaceMouse controller for Three.js cameras.
 * Uses the 3Dconnexion WebDriver API which requires:
 * - 3Dconnexion driver software installed
 * - 3DxWare service running
 * - The 3dconnexion.min.js library loaded
 */
export class SpaceMouseControls {
  /**
   * Whether the controls are enabled.
   */
  enabled: boolean = true;

  /**
   * The camera to control.
   */
  camera: Camera;

  /**
   * The DOM element to attach event listeners to.
   */
  domElement: HTMLElement;

  /**
   * Translation speed multiplier.
   */
  translationSpeed: number = 1.0;

  /**
   * Rotation speed multiplier.
   */
  rotationSpeed: number = 1.0;

  /**
   * Target point for orbit-style rotation.
   */
  target: Vector3;

  /**
   * Model bounding box for zoom-to-fit operations.
   */
  modelExtents: { min: Vector3; max: Vector3 } | null = null;

  private _3dconnexion: _3Dconnexion | null = null;
  private _connected: boolean = false;
  private _initialized: boolean = false;
  private _tempMatrix: Matrix4 = new Matrix4();
  private _scriptLoading: boolean = false;

  constructor(camera: Camera, domElement: HTMLElement, target?: Vector3) {
    this.camera = camera;
    this.domElement = domElement;
    this.target = target || new Vector3(0, 0, 0);

    console.log('[SpaceMouseControls] Initializing 3Dconnexion integration...');

    // Load the 3Dconnexion library if not already loaded
    this._loadLibrary();
  }

  private _loadLibrary(): void {
    if (typeof window._3Dconnexion !== 'undefined') {
      this._initialize();
      return;
    }

    if (this._scriptLoading) {
      return;
    }

    this._scriptLoading = true;

    // Determine the base URL from the current script location
    let scriptUrl = '';

    // Try to detect from current script tags (for Grafana plugin)
    const scripts = document.getElementsByTagName('script');
    for (let i = 0; i < scripts.length; i++) {
      const src = scripts[i].src;
      if (src.includes('gov-nasa-jpl-honeycomb-app')) {
        // Extract the base path
        const match = src.match(/(.*gov-nasa-jpl-honeycomb-app\/)/);
        if (match) {
          scriptUrl = match[1] + 'static/3dconnexion.min.js';
          break;
        }
      }
    }

    // If we didn't find a Grafana-style path, use a simple relative path (for Caspian)
    if (!scriptUrl) {
      scriptUrl = 'static/3dconnexion.min.js';
    }

    // Load the library
    const script = document.createElement('script');
    script.src = scriptUrl;
    script.async = true;

    console.log('[SpaceMouseControls] Loading library from:', script.src);

    script.onload = () => {
      console.log('[SpaceMouseControls] 3Dconnexion library loaded successfully');
      this._scriptLoading = false;
      this._initialize();
    };

    script.onerror = (error) => {
      console.error('[SpaceMouseControls] Failed to load 3dconnexion.min.js from:', script.src);
      console.error('[SpaceMouseControls] Error:', error);
      console.error('[SpaceMouseControls] Make sure the library is in the static folder');
      this._scriptLoading = false;
    };

    document.head.appendChild(script);
  }

  private _initialize(): void {
    if (this._initialized || typeof window._3Dconnexion === 'undefined') {
      return;
    }

    this._initialized = true;

    const client: _3Dconnexion.Client = {
      onConnect: this._onConnect.bind(this),
      on3dmouseCreated: this._on3dmouseCreated.bind(this),
      onDisconnect: this._onDisconnect.bind(this),
      onStartMotion: this._onStartMotion.bind(this),
      onStopMotion: this._onStopMotion.bind(this),

      // View callbacks
      getViewMatrix: this._getViewMatrix.bind(this),
      setViewMatrix: this._setViewMatrix.bind(this),
      getViewFrustum: this._getViewFrustum.bind(this),
      getFov: this._getFov.bind(this),
      setFov: this._setFov.bind(this),
      getPerspective: this._getPerspective.bind(this),
      getViewRotatable: () => true,

      // Model callbacks
      getModelExtents: this._getModelExtents.bind(this),
      getUnitsToMeters: () => 1.0, // Assume meters

      // Pivot callbacks
      getPivotPosition: this._getPivotPosition.bind(this),

      // Coordinate system
      getCoordinateSystem: this._getCoordinateSystem.bind(this),
      getFrontView: this._getFrontView.bind(this),

      // Pointer position
      getPointerPosition: this._getPointerPosition.bind(this),

      // Transaction
      setTransaction: this._setTransaction.bind(this),
    };

    try {
      this._3dconnexion = new window._3Dconnexion(client);
      const connected = this._3dconnexion.connect();

      if (!connected) {
        console.warn('[SpaceMouseControls] Could not connect to 3Dconnexion driver');
        console.warn('[SpaceMouseControls] Make sure 3DxWare service is running');
      }
    } catch (error) {
      console.error('[SpaceMouseControls] Error initializing 3Dconnexion:', error);
    }
  }

  private _onConnect(): void {
    console.log('[SpaceMouseControls] Connected to 3Dconnexion driver');
    this._connected = true;

    if (this._3dconnexion) {
      // Make the domElement focusable if it isn't already
      if (!this.domElement.hasAttribute('tabindex')) {
        this.domElement.setAttribute('tabindex', '0');
      }

      // Create the 3D mouse controller
      this._3dconnexion.create3dmouse(this.domElement, 'Honeycomb Viewer');
    }
  }

  private _on3dmouseCreated(): void {
    console.log('[SpaceMouseControls] 3D mouse created successfully');
  }

  private _onDisconnect(reason: string): void {
    console.log('[SpaceMouseControls] Disconnected:', reason);
    this._connected = false;
  }

  private _onStartMotion(): void {
    // Motion started
  }

  private _onStopMotion(): void {
    // Motion stopped
  }

  private _getViewMatrix(): number[] {
    // Three.js uses column-major matrices, which is what 3Dconnexion expects
    this.camera.updateMatrixWorld();
    return this.camera.matrixWorld.toArray();
  }

  private _setViewMatrix(matrix: number[]): void {
    // Update camera from the matrix provided by 3Dconnexion
    this._tempMatrix.fromArray(matrix);
    this._tempMatrix.decompose(this.camera.position, this.camera.quaternion, this.camera.scale);
    this.camera.updateMatrixWorld();
  }

  private _getViewFrustum(): number[] {
    if (this.camera instanceof PerspectiveCamera) {
      const fov = this.camera.fov;
      const aspect = this.camera.aspect;
      const near = this.camera.near;
      const far = this.camera.far;

      const tanHalfFov = Math.tan((fov * Math.PI) / 360);
      const bottom = -near * tanHalfFov;
      const top = -bottom;
      const left = bottom * aspect;
      const right = -left;

      return [left, right, bottom, top, near, far];
    }

    // Default frustum for orthographic camera
    return [-1, 1, -1, 1, 0.1, 1000];
  }

  private _getFov(): number {
    if (this.camera instanceof PerspectiveCamera) {
      // Convert vertical FOV to diagonal FOV in radians
      const vfov = (this.camera.fov * Math.PI) / 180;
      const aspect = this.camera.aspect;
      const dfov = 2 * Math.atan(Math.tan(vfov / 2) * Math.sqrt(1 + aspect * aspect));
      return dfov;
    }
    return Math.PI / 3; // Default 60 degrees
  }

  private _setFov(fov: number): void {
    if (this.camera instanceof PerspectiveCamera) {
      // Convert diagonal FOV from radians to vertical FOV in degrees
      const aspect = this.camera.aspect;
      const vfov = 2 * Math.atan(Math.tan(fov / 2) / Math.sqrt(1 + aspect * aspect));
      this.camera.fov = (vfov * 180) / Math.PI;
      this.camera.updateProjectionMatrix();
    }
  }

  private _getPerspective(): boolean {
    return this.camera instanceof PerspectiveCamera;
  }

  private _getModelExtents(): number[] {
    if (this.modelExtents) {
      return [
        this.modelExtents.min.x,
        this.modelExtents.min.y,
        this.modelExtents.min.z,
        this.modelExtents.max.x,
        this.modelExtents.max.y,
        this.modelExtents.max.z,
      ];
    }

    // Default extents: 10m cube centered at origin
    return [-5, -5, -5, 5, 5, 5];
  }

  private _getPivotPosition(): number[] {
    return [this.target.x, this.target.y, this.target.z];
  }

  private _getCoordinateSystem(): number[] {
    // Three.js coordinate system: X right, Y up, Z out (towards viewer)
    // This is the identity matrix
    return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  }

  private _getFrontView(): number[] {
    // Front view is the identity matrix (looking down -Z axis)
    return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  }

  private _getPointerPosition(): number[] {
    // Get mouse position on the near plane
    // This is a simplified implementation
    return [0, 0, 0];
  }

  private _setTransaction(transaction: number): void {
    // transaction > 0: start of frame
    // transaction === 0: end of frame
    if (transaction === 0) {
      // Request a render at the end of each transaction
      this.domElement.dispatchEvent(new CustomEvent('spacemouse-change'));
    }
  }

  /**
   * Disposes of the controls and removes event listeners.
   */
  dispose(): void {
    if (this._3dconnexion) {
      this._3dconnexion.delete3dmouse();
      this._3dconnexion = null;
    }
    this._connected = false;
    this._initialized = false;
  }

  /**
   * Returns true if a 3Dconnexion device is currently connected.
   */
  isConnected(): boolean {
    return this._connected;
  }

  /**
   * Returns the name of the connected device, or null if none.
   */
  getDeviceName(): string | null {
    return this._connected ? '3Dconnexion Device' : null;
  }

  /**
   * Sets the model bounding box for better zoom-to-fit behavior.
   */
  setModelExtents(min: Vector3, max: Vector3): void {
    this.modelExtents = { min, max };
  }
}
