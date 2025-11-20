import { Object3D, Scene } from 'three';
import type { URDFRobot } from 'urdf-loader';

interface HierarchyInfo {
    key: string;
    name: string;
    depth: number;
    expanded: boolean;
    isLeaf: boolean;
    object: Object3D;
    [INFO_CLASS]: InfoClass | null;
}

interface InfoClass {
    priority: number;
    canHandle(obj: Object3D): boolean;
    update(obj: Object3D, info: HierarchyInfo): void;
    getDetails(obj: Object3D, details: DetailInfo[]): void;
}

interface DetailInfo {
    name?: string;
    label?: string;
    value?: number;
    readOnly?: boolean;
}

// URDFRobot already has joints property with proper types from urdf-loader

class DefaultObjectInfo implements InfoClass {
    priority: number;

    constructor() {
        this.priority = 0;
    }

    canHandle(obj: Object3D): boolean {
        return true;
    }

    update(obj: Object3D, info: HierarchyInfo): void {
        info.name = obj.name || obj.type;
        info.isLeaf = obj.children.length === 0;
    }

    getDetails(obj: Object3D, details: DetailInfo[]): void {
        return;
    }
}

const INFO_CLASS = Symbol('Info Class');
export class SceneHierarchy {
    scene: Scene;
    cachedInfo: WeakMap<Object3D, HierarchyInfo>;
    displayList: HierarchyInfo[];
    infoClasses: InfoClass[];
    cachedDetails: DetailInfo[] | null;
    lastDetailObj: Object3D | null;
    details: DetailInfo[];

    constructor(scene: Scene) {
        this.scene = scene;
        this.cachedInfo = new WeakMap();
        this.displayList = [];
        this.infoClasses = [new DefaultObjectInfo()];

        this.cachedDetails = null;
        this.lastDetailObj = null;
        this.details = [];

        this.setExpanded(scene, true);

        // TODO: this is temporary -- move it out when the hierarchy implementation is complete
        this.registerInfoClass({
            priority: 1,
            canHandle(obj: Object3D): boolean {
                return (obj as any).isURDFRobot;
            },
            update(obj: Object3D, info: HierarchyInfo): void {
                info.name = obj.name;
                info.isLeaf = true;
            },
            getDetails(obj: Object3D, target: DetailInfo[]): void {
                const robot = obj as URDFRobot;
                let count = 0;
                for (const key in robot.joints) {
                    const joint = robot.joints[key];

                    if (joint.jointType !== 'continuous' && joint.jointType !== 'revolute') {
                        continue;
                    }
                    if (target.length <= count) {
                        target.push({});
                    }

                    const details = target[count];
                    details.name = key;
                    details.label = key;
                    details.value = Number(joint.angle);
                    details.readOnly = true;

                    count++;
                }

                (window as any).detailsTarget = target;
                target.sort((a, b) => {
                    if (a.name === b.name) {
                        return 0;
                    } else {
                        return (a.name ?? '') < (b.name ?? '') ? -1 : 1;
                    }
                });
            },
        });
    }

    _initInfo(obj: Object3D): HierarchyInfo {
        const cachedInfo = this.cachedInfo;
        let info = cachedInfo.get(obj);
        if (!info) {
            info = {
                key: obj.uuid,
                name: '',
                depth: 0,
                expanded: false,
                isLeaf: false,
                object: obj,
                [INFO_CLASS]: null,
            };
            cachedInfo.set(obj, info);
        }
        return info;
    }

    setExpanded(obj: Object3D, state: boolean): void {
        const info = this._initInfo(obj);
        info.expanded = state;
    }

    update() {
        const scope = this;
        const infoClasses = this.infoClasses;
        const displayList = this.displayList;
        displayList.length = 0;
        traverse(this.scene);

        function traverse(obj: Object3D, depth = 0) {
            if (!obj.visible) return;
            if ((obj.layers.mask & 1) === 0) return;

            const info = scope._initInfo(obj);
            let desc = info[INFO_CLASS];
            if (!desc) {
                for (let i = 0, l = infoClasses.length; i < l; i++) {
                    const item = infoClasses[i];
                    if (item.canHandle(obj)) {
                        desc = item;
                        break;
                    }
                }
                info[INFO_CLASS] = desc;
            }

            info.depth = depth;
            if (desc) {
                desc.update(obj, info);
            }
            displayList.push(info);

            if (!info.isLeaf && info.expanded) {
                const children = obj.children;
                for (let i = 0, l = children.length; i < l; i++) {
                    traverse(children[i], depth + 1);
                }
            }
        }
    }

    registerInfoClass(desc: InfoClass): void {
        const infoClasses = this.infoClasses;
        infoClasses.push(desc);
        infoClasses.sort((a, b) => b.priority - a.priority);
    }

    getDetails(obj: Object3D): DetailInfo[] {
        if (obj !== this.lastDetailObj) {
            this.details = [];
            this.lastDetailObj = obj;
        }

        const details = this.details;
        const info = this._initInfo(obj);
        const infoClass = info[INFO_CLASS];
        if (infoClass) {
            infoClass.getDetails(obj, details);
        }

        return details;
    }

    getInfo(obj: Object3D): HierarchyInfo {
        const info = this._initInfo(obj);
        return info;
    }
}
