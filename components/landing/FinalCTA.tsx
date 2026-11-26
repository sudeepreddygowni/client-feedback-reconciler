import React from "react";
import Link from "next/link";

export const FinalCTA: React.FC = () => {
  return (
    <section className="ctab">
      <div className="wrap">
        <h2 className="reconciler-h2">Start your next revision with clarity.</h2>
        <p>
          Paste the messy thread. Get a brief you can check against the client&rsquo;s own words.
        </p>
        <Link className="btn w l" href="/workspace">
          Open workspace
        </Link>
      </div>
    </section>
  );
};
