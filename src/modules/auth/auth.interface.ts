export type Trole = "attendee" | "organizer";

export interface Iuser {
    name : string ;
    email : string;
    password : string;
    role?: Trole;
}

export type Ilogin = Pick<Iuser, "email" | "password">;

// What we store inside the JWT, and what req.user holds
export interface IjwtUser {
    id : number;
    role : Trole;
}
