export type Role = 'USER' | 'ADMIN';
export interface Actor {
    id: number;
    role: Role;
}
export interface InternalUser extends Actor {
    name: string;
    email: string;
    passwordHash: string;
}
export interface LoginInput {
    email: string;
    password: string;
}
export interface EventRecord {
    id: number;
    title: string;
    ownerId: number;
}
export interface EventPatch {
    title: string;
}
export interface EventsRepository {
    findById(id: number): Promise<EventRecord | null>;
    list(): Promise<EventRecord[]>;
    updateTitle(id: number, title: string): Promise<EventRecord>;
}
export interface UsersRepository {
    findByEmail(email: string): Promise<InternalUser | null>;
    findById(id: number): Promise<InternalUser | null>;
}
export interface AuthDependencies {
    users: UsersRepository;
    dummyHash: string;
    hashPassword: (password: string) => Promise<string>;
    verifyPassword: (password: string, hash: string) => Promise<boolean>;
    issueAccessToken: (userId: number) => string;
    verifyAccessToken: (token: string) => {
        id: number;
    };
    logger: (event: 'LOGIN_OK' | 'LOGIN_DENIED' | 'SERVER_ERROR', requestId: string) => void;
}
export interface MaterialRecord {
    id: string;
    eventId: number;
    size: number;
    type: 'image/png';
    storedName: string;
}
export interface MaterialsRepository {
    savePng(eventId: number, buffer: Buffer): Promise<MaterialRecord>;
    listByEvent(eventId: number): Promise<MaterialRecord[]>;
}
export interface AppDependencies extends AuthDependencies {
    materials: MaterialsRepository;
    events: EventsRepository;
}
declare global {
    namespace Express {
        interface Request {
            user?: Actor;
        }
    }
}
