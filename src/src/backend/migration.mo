import Map "mo:core/Map";
import Principal "mo:core/Principal";

module {
  type UserRole = {
    #customer;
    #merchant;
    #admin;
  };

  type UserProfile = {
    name : Text;
    role : UserRole;
    isSuspended : Bool;
  };

  type OldActor = {
    userProfiles : Map.Map<Principal, UserProfile>;
  };

  type NewActor = {
    userProfiles : Map.Map<Principal, UserProfile>;
  };

  public func run(old : OldActor) : NewActor {
    old;
  };
};
