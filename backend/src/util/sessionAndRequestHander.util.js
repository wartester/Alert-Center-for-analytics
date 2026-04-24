import mongoose from 'mongoose';

export const sessionHandler = (routeHandler, sessionExists = false) => {

  return async (req, res) => {

    let session = null;
    try {

      if (sessionExists) {

        session = await mongoose.startSession();
        session.startTransaction();

      }

      const result = await routeHandler(req, res, session);

      if (sessionExists)
        await session.commitTransaction();

      if (result && !res.headersSent)
        res.status(result.status || 200).json(result.data || result);


    } catch (err) {

      console.error("session error:", err);

      if (session)
        await session.abortTransaction();


      if (!res.headersSent)
        res
          .status(500)
          .json({ error: err.message || "Transaction failed" });

    } finally {

      if (session)
        await session.endSession();

    }

  };

};



