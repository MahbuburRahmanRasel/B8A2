
export interface Iuser {
    name : string ;
    email : string;
    password : string;
    role?: "attendee" | "organizer";
}